// Cohesive facial configurations shared by the live controller and rig lab.
// Angry is a lab-only calibration; no public event can request it.
export const expressions = {
  neutral: {},
  happy: { smile: .94, mouth: .35, cheek: .55, leftEye: .80, rightEye: .84, leftBrow: .17, rightBrow: .09 },
  laughing: { smile: 1, mouth: .98, cheek: .87, leftEye: .29, rightEye: .32, leftBrow: .29, rightBrow: .23, pitch: -.16 },
  angry: { smile: -.91, mouth: .014, browAngle: .93, leftBrow: -.67, rightBrow: -.63, leftEye: .48, rightEye: .46, pitch: .08 },
  thinking: { smile: -.17, mouth: .034, leftBrow: 1, rightBrow: -.08, browAngle: -.34, asymmetry: -.46, gazeX: -.86, gazeY: -.69, yaw: -.28, roll: -.47 },
  focused: { leftEye: .63, rightEye: .66, leftBrow: -.23, rightBrow: -.25, browAngle: .34, smile: 0, mouth: .016 },
  surprised: { round: .99, mouth: .76, lowerJaw: .57, smile: 0, leftEye: 1.1, rightEye: 1.1, leftBrow: .89, rightBrow: .80, browAngle: -.18, pitch: -.10 },
  bored: { pitch: .08, roll: .22, leftEye: .60, rightEye: .70, gazeX: .37, gazeY: .11, smile: -.14, mouth: .014 },
  drowsy: { leftEye: .45, rightEye: .51, pitch: .26, roll: .12, mouth: .022 },
  yawning: { leftEye: .08, rightEye: .11, mouth: .99, round: 1, lowerJaw: 1, smile: 0, pitch: -.17, roll: -.14, leftBrow: .09 },
  sleeping: { leftEye: 0, rightEye: 0, pitch: .40, roll: .20, smile: 0, leftBrow: 0, rightBrow: 0, mouth: .006 },
  waking: { leftEye: .64, rightEye: .54, pitch: .13, leftBrow: .21, rightBrow: .10, mouth: .013, gazeY: -.07 },
  wink: { leftEye: .86, rightEye: .016, smile: .64, mouth: .16, cheek: .38, rightBrow: .23, roll: .13 },
};
