// pyodide is loaded from the cdn rather than bundled, to keep the package small
// programs run in a worker, so it is imported as an es module rather than with a script tag

import type { PyodideInterface } from "pyodide";

// keep in step with the pyodide dev dependency, so the types match what is loaded
const PYODIDE_VERSION = "0.23.4";
const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export const load_pyodide = async (): Promise<PyodideInterface> => {
    const { loadPyodide } = await import(/* webpackIgnore: true */ `${PYODIDE_URL}pyodide.mjs`) as typeof import("pyodide");
    return await loadPyodide({ indexURL: PYODIDE_URL });
};
