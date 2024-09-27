import { ANSI, NEWLINE } from "ollieos/src/term_ctl";
import type { AsyncProgram } from "ollieos/src/types";

import { loadPyodide } from "../pyodide_loader";

let last_stdout = "";
let current_stderr = "";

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
        const py = await loadPyodide({ // load pyodide using the custom callbacks
            //stdout: (data) => {
            //    // replace \n not starting with \r with \r\n
            //    data = data.replace(/(?<!\r)\n/g, "\r\n");
            //    term.write(data);
            //    last_stdout = data;
            //},
            //stderr: (data) => {
            //    // replace \n not starting with \r with \r\n
            //    data = data.replace(/(?<!\r)\n/g, "\r\n");
            //    term.write(`${PREFABS.error}${data}${STYLE.reset_all}`);
            //},
            // TODO: make sync method of getting keypress on terminal, or make terminal provide a synchronous input prompt to allow stdin
            // TODO: add newline after each input prompt? need to check args... would be better to just implement stdin properly somehow or override input() in python as a cheap trick
            stdin: () => {
                // prompt using last stdout
                // an improvement to the default stdin prompt

                return prompt(`Last stdout:\n${last_stdout}\n\nEnter stdin:`);
            }
        });

        py.setStdout({
            isatty: true, raw: (data: number) => {
                const char = String.fromCharCode(data);
                
                if (char === "\n") {
                    term.write(NEWLINE);
                    last_stdout = "";
                    return;
                }

                term.write(char);
                last_stdout += char;
            }
        });

        py.setStderr({
            isatty: true, raw: (data: number) => {
                const char = String.fromCharCode(data);

                if (char === "\n") {
                    term.write(`${PREFABS.error}${current_stderr}${STYLE.reset_all}`);
                    current_stderr = "";
                    return;
                }

                current_stderr += char;
            }
        });

        // TODO: stdout is kinda broken, it sometimes just wont print anything once its run a couple times
        // although this could just be because the pyodide instance is shared
        // TODO: reset pyodide instance each time, but avoid calling loadPyodide each time
        // perhaps keep a source of truth for the pyodide instance and copy it each time then roll back to the source of truth when done
        // also, sometimes newlines arent breaking, esp after input()
                

        // run the python code
        py.runPython(value);

        // TODO: determine how to get exit code from python
        // TODO: disable js module
        // TODO: repl

        return 0;
    }
} as AsyncProgram;
