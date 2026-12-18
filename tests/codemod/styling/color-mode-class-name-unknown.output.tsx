// The codemod can't tell where the app's styled-system is
// TODO(cerberus-v2): data-color-mode is a class in v2. Add the mode (light, dark or system) to className. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#color-modes-use-class-names [color-mode-class-name]
export const Card = () => <div className={classes()} data-color-mode="dark" />
