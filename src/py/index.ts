import { ANSI } from "ollieos/src/term_ctl";

import type { AsyncProgram } from "ollieos/src/types";

import { PyodideInterface } from "pyodide";

export default {
    name: "py",
    description: "Python interpreter powered by Pyodide",
    usage_suffix: "",
    arg_descriptions: {},
    async_main: async (data) => {
        // extract from data to make code less verbose
        const { args, term } = data;

        // extract from ANSI to make code less verbose
        const { PREFABS, STYLE } = ANSI;

        const file_arg = args[0];

        if (!file_arg) {
            term.writeln(`${PREFABS.error} No file specified. REPL is not supported yet.${STYLE.reset_all}`);
            return 1;
        }

        const fs = term.get_fs();
        const full_path = fs.join(fs.get_cwd(), file_arg);

        if (!fs.exists(full_path)) {
            term.writeln(`${PREFABS.error} File not found.${STYLE.reset_all}`);
            return 1;
        }

        const value = fs.read_file(full_path) as string;

        // prepare pyodide
        // fetch the loadPyodide function exposed from the window object (due to the way pyodide is loaded)
        const loadPyodide = (window as any).loadPyodide;
        const py: PyodideInterface = await loadPyodide({ // load pyodide using the custom callbacks
            stdout: (data) => {
                term.write(data);
            },
            stderr: (data) => {
                term.write(`${PREFABS.error}${data}${STYLE.reset_all}`);
            }
        });

        // run the python code
        py.runPython(value);

        // TODO: determine how to get exit code from python
        // TODO: disable js module
        // TODO: repl

        return 0;
    }
} as AsyncProgram;
