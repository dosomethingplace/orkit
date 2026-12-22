// What each color means in Pod. These are the colors of Tide, so tests/pod-colors.test.mjs compares
// them. They stay the same in every Orca theme, whose own ring color is often too faint to see.
// What is painted on the water keeps its own colors, except the badge of a failure.
export const roles = {
  deep: { attention: '#ff8157', failed: '#ff8990', working: '#8fc4ff', done: '#74d7d4', focus: '#ff8157' },
  salt: { attention: '#b33910', failed: '#ac263b', working: '#155fa6', done: '#006c72', focus: '#b33910' }
}
// The ! on the badge of a failure.
export const failedSign = { deep: '#080d11', salt: '#fbf8ef' }
