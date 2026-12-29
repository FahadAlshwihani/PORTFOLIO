// Cohesive facial configurations shared by the live controller and rig lab.
// Angry is a lab-only calibration; no public event can request it.
export const expressions = {
  neutral: {},
  happy: { smile: .8, mouth: .29, cheek: .48, leftEye: .82, rightEye: .85 },
  laughing: { smile: 1, mouth: .98, cheek: .87, leftEye: .29, rightEye: .32, leftBrow: .29, rightBrow: .23, pitch: -.16 },
  angry: { smile: -.91, mouth: .014, browAngle: .93, leftBrow: -.67, rightBrow: -.63, leftEye: .48, rightEye: .46, pitch: .08 },
  thinking: { smile: -.08, mouth: .045, leftBrow: .79, rightBrow: -.19, browAngle: -.23, asymmetry: -.38, gazeX: -.78, gazeY: -.47, yaw: -.26, roll: -.42 },
  focused: { leftEye: .66, rightEye: .71, leftBrow: -.22, rightBrow: -.31, browAngle: .30, mouth: .023 },
  surprised: { round: .96, mouth: .72, leftEye: 1.1, rightEye: 1.1, leftBrow: .89, rightBrow: .80, browAngle: -.18, pitch: -.10 },
  bored: { pitch: .09, roll: .12, leftEye: .68, rightEye: .72, gazeX: .22, mouth: .025 },
  drowsy: { leftEye: .45, rightEye: .51, pitch: .26, roll: .12, mouth: .022 },
  yawning: { leftEye: .08, rightEye: .11, mouth: .99, round: .98, pitch: -.17, roll: -.14, leftBrow: .09 },
  sleeping: { leftEye: 0, rightEye: 0, pitch: .40, roll: .20, mouth: .006 },
  waking: { leftEye: .64, rightEye: .54, pitch: .13, leftBrow: .21, rightBrow: .10, mouth: .013, gazeY: -.07 },
  wink: { leftEye: .86, rightEye: .016, smile: .64, mouth: .16, cheek: .38, rightBrow: .23, roll: .13 },
};
