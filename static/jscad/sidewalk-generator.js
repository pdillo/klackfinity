// --- KLACKFINITY PARAMETRIC SIDEWALK WITH CURB GENERATOR ---

const {
  primitives,
  booleans,
  transforms,
  extributions,
} = require("@jscad/modeling");
const { cuboid, cylinder } = primitives;
const { union, subtract } = booleans;
const { translate, rotate } = transforms;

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
      max: 20,
      caption: "Grid Length (Y units)",
    },
    {
      name: "slabHeight",
      type: "number",
      initial: 11.43,
      min: 5.0,
      max: 20.0,
      step: 0.01,
      caption: "Slab Height (mm)",
    },
    {
      name: "curbRadius",
      type: "number",
      initial: 2.5,
      min: 0.0,
      max: 5.0,
      step: 0.5,
      caption: "Curb Radius (mm)",
    },
    {
      name: "includeSockets",
      type: "checkbox",
      checked: true,
      caption: "Bottom Dowel Sockets",
    },
  ];
};

// 2. Main Render Engine
const main = (params) => {
  const u = 42.0;
  const inch = 25.4;

  const totalWidth = params.gridX * u;
  const totalLength = params.gridY * u;
  const slabHeight = params.slabHeight;
  const curbRadius = params.curbRadius;

  // --- STEP 1: GENERATE BRUTALIST SLAB WITH ROUNDED CURB ---
  // We use a main block and subtract a negative corner space filleted by a cylinder
  let baseSlab = translate(
    [totalLength / 2, totalWidth / 2, slabHeight / 2],
    cuboid({ size: [totalLength, totalWidth, slabHeight] }),
  );

  if (curbRadius > 0) {
    // Negative cutting block for the edge
    const cutSize = curbRadius * 2;
    let cornerCutter = translate(
      [totalLength / 2, curbRadius, slabHeight - curbRadius],
      cuboid({ size: [totalLength + 2, cutSize, cutSize] }),
    );

    // Smooth rounding fillet cylinder
    let filletCylinder = translate(
      [totalLength / 2, curbRadius, slabHeight - curbRadius],
      rotate(
        [0, Math.PI / 2, 0],
        cylinder({ radius: curbRadius, height: totalLength + 4 }),
      ),
    );

    // Subtract out the sharp corner edge profile
    cornerCutter = subtract(cornerCutter, filletCylinder);
    baseSlab = subtract(baseSlab, cornerCutter);
  }

  // --- STEP 2: GENERATE THE CONTROL JOINTS (GROOVES) ---
  const jointW = 0.5;
  const jointD = 1.0;
  const curbReveal = 11.43; // Standard distance from front face to long groove
  let cuts = [];

  // 1. Longitudinal Curb Reveal Groove (runs parallel to curb face length)
  cuts.push(
    translate(
      [totalLength / 2, curbReveal, slabHeight - jointD / 2 + 0.01],
      cuboid({ size: [totalLength + 2, jointW, jointD] }),
    ),
  );

  // 2. Transverse Control Grooves (wrap down top and front face)
  // Placed dynamically every 2 units (84mm) along the Y-axis length
  for (let i = 1; i < Math.floor(params.gridY / 2); i++) {
    const posLength = i * (u * 2);

    // Top surface groove segment
    cuts.push(
      translate(
        [posLength, totalWidth / 2, slabHeight - jointD / 2 + 0.01],
        cuboid({ size: [jointW, totalWidth + 2, jointD] }),
      ),
    );

    // Vertical front curb face segment
    cuts.push(
      translate(
        [posLength, jointD / 2 - 0.01, slabHeight / 2],
        cuboid({ size: [jointW, jointD, slabHeight + 2] }),
      ),
    );
  }

  // Apply all control joints cuts to the main slab
  let output = subtract(baseSlab, union(cuts));

  // --- STEP 3: GENERATE THE UNDERCARRIAGE DOWEL SOCKETS ---
  if (params.includeSockets) {
    const pegCount = 2;
    const pegD = 0.5 * inch;
    const pegH = 0.25 * inch;
    const pegTaper = 1.5;
    const holeTol = 0.5;

    const targetD1 = pegD + holeTol;
    const targetD2 = pegD - pegTaper + holeTol;
    const spacing = totalLength / (pegCount + 1);

    let sockets = [];
    for (let i = 1; i <= pegCount; i++) {
      // OpenJSCAD builds cylinders from center, so we make them slightly tall and offset them
      const socket = translate(
        [i * spacing, totalWidth / 2, pegH / 2 - 0.1],
        cylinder({
          radius1: targetD1 / 2,
          radius2: targetD2 / 2,
          height: pegH + 0.2,
          segments: 32,
        }),
      );
      sockets.push(socket);
    }
    output = subtract(output, union(sockets));
  }

  return output;
};

module.exports = { main, getParameterDefinitions };
