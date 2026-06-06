// --- KLACKFINITY CARRIER SLAB GENERATOR (With Magnet Toggle) ---

const { primitives, booleans, hulls, transforms } = require("@jscad/modeling");
const { cuboid, cylinder } = primitives;
const { union, subtract } = booleans;
const { hull } = hulls;
const { translate } = transforms;

// 1. Define UI Controls
const getParameterDefinitions = () => {
  return [
    {
      name: "gridX",
      type: "int",
      initial: 2,
      min: 1,
      max: 10,
      caption: "Grid Width (X units)",
    },
    {
      name: "gridY",
      type: "int",
      initial: 6,
      min: 1,
      max: 10,
      caption: "Grid Length (Y units)",
    },
    {
      name: "slabHeight",
      type: "number",
      initial: 5.0,
      min: 2.0,
      max: 15.0,
      step: 0.5,
      caption: "Slab Thickness (mm)",
    },
    {
      name: "dowelType",
      type: "choice",
      caption: "Dowel Style",
      values: ["none", "stubby", "arrested"],
      captions: [
        "No Dowels (Flush)",
        '1/4" Stubby (Standard)',
        "Arrested (Nail-Head)",
      ],
      initial: "stubby",
    },
    {
      name: "magnetHoles",
      type: "checkbox",
      checked: false,
      caption: "Include Magnet/Screw Holes",
    }, // <-- The new toggle!
  ];
};

// 2. The Main Render Engine
const main = (params) => {
  const u = 42.0;
  const inch = 25.4;

  const totalWidth = params.gridX * u;
  const totalLength = params.gridY * u;
  const slabHeight = params.slabHeight;

  let parts = [];

  // --- COMPONENT A: THE GRIDFINITY FOOT ---
  const roundedSquareSlice = (width, r, z) => {
    const off = (u - width) / 2;
    const c1 = translate(
      [off + r, off + r, z],
      cylinder({ radius: r, height: 0.01 }),
    );
    const c2 = translate(
      [u - off - r, off + r, z],
      cylinder({ radius: r, height: 0.01 }),
    );
    const c3 = translate(
      [off + r, u - off - r, z],
      cylinder({ radius: r, height: 0.01 }),
    );
    const c4 = translate(
      [u - off - r, u - off - r, z],
      cylinder({ radius: r, height: 0.01 }),
    );
    return hull(c1, c2, c3, c4);
  };

  const makeFoot = () => {
    const r = 3.5;
    const bot = roundedSquareSlice(36.2, r, 0.005);
    const mid1 = roundedSquareSlice(37.2, r, 0.5);
    const mid2 = roundedSquareSlice(37.2, r, 2.0);
    const top = roundedSquareSlice(41.5, r, 4.15);

    let footBody = union(hull(bot, mid1), hull(mid1, mid2), hull(mid2, top));

    // Only punch out the holes if the checkbox is active
    if (params.magnetHoles) {
      const d_hole = 26.0;
      const r_hole = 3.25; // 6.5mm diameter standard Gridfinity hole
      const h_hole = 2.4;
      let holes = [];

      for (let x_off of [u / 2 - d_hole / 2, u / 2 + d_hole / 2]) {
        for (let y_off of [u / 2 - d_hole / 2, u / 2 + d_hole / 2]) {
          holes.push(
            translate(
              [x_off, y_off, h_hole / 2 - 0.1],
              cylinder({ radius: r_hole, height: h_hole + 0.2 }),
            ),
          );
        }
      }
      return subtract(footBody, union(holes));
    }

    return footBody;
  };

  // Generate the 3D Foot pattern
  const singleFoot = makeFoot();
  for (let x = 0; x < params.gridX; x++) {
    for (let y = 0; y < params.gridY; y++) {
      parts.push(translate([x * u, y * u, 0], singleFoot));
    }
  }

  // --- COMPONENT B: THE MAIN SLAB ---
  let slab = translate(
    [totalWidth / 2, totalLength / 2, 4.15 + slabHeight / 2],
    cuboid({ size: [totalWidth, totalLength, slabHeight] }),
  );
  parts.push(slab);

  // --- COMPONENT C: DOWELS & ARRESTING HEADS ---
  if (params.dowelType !== "none") {
    const peg_r = (0.5 * inch) / 2;
    const peg_h = 0.25 * inch;
    const r_taper = 0.75;
    const z_start = 4.15 + slabHeight;

    let y_positions = [];
    if (params.gridY <= 2) {
      y_positions = [totalLength / 2];
    } else {
      y_positions = [u * 1, u * (params.gridY - 1)];
    }

    y_positions.forEach((posY) => {
      const pegBase = translate(
        [totalWidth / 2, posY, z_start + 0.05],
        cylinder({ radius: peg_r, height: 0.1 }),
      );
      const pegTop = translate(
        [totalWidth / 2, posY, z_start + peg_h - 0.05],
        cylinder({ radius: peg_r - r_taper, height: 0.1 }),
      );
      let peg = hull(pegBase, pegTop);

      if (params.dowelType === "arrested") {
        const head = translate(
          [totalWidth / 2, posY, z_start + peg_h + 1.5],
          cylinder({ radius: peg_r + 2.0, height: 3.0 }),
        );
        peg = union(peg, head);
      }

      parts.push(peg);
    });
  }

  return union(parts);
};

module.exports = { main, getParameterDefinitions };
