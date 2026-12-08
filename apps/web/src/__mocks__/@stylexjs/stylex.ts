const stylexMock = {
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
  props: (...styles: unknown[]) => ({
    className: styles
      .flat(Infinity)
      .filter(Boolean)
      .map((_s, i) => `sx-${i}`)
      .join(" "),
  }),
  defineVars: <T extends Record<string, unknown>>(vars: T): T => vars,
  createTheme: <T extends Record<string, unknown>>(
    _vars: T,
    overrides: Partial<T>
  ) => overrides,
};

export default stylexMock;
export const create = stylexMock.create;
export const props = stylexMock.props;
export const defineVars = stylexMock.defineVars;
export const createTheme = stylexMock.createTheme;
