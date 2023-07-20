// reduce bundle size by not including the pyodide data
// we will instruct the browser to load pyodide via a script tag and replace the local loadPyodide function with the window.loadPyodide function

import type { PyodideInterface } from "pyodide";

export const loadPyodide = async (options?: {
    indexURL?: string;
    lockFileURL?: string;
    homedir?: string;
    fullStdLib?: boolean;
    stdLibURL?: string;
    stdin?: () => string;
    stdout?: (msg: string) => void;
    stderr?: (msg: string) => void;
    jsglobals?: object;
    args?: string[];
    _node_mounts?: string[];
}): Promise<PyodideInterface> => {
    // look for existing pyodide
    const existing = document.querySelector("#defer_py");
    if (existing) {
        if (!existing.classList.contains("loaded")) {
            // wait for pyodide to load
            await new Promise((resolve) => {
                existing.addEventListener("load", () => {
                    existing.classList.add("loaded");
                    resolve(null);
                });
            });
        }

        return (window as any).loadPyodide(options);
    }

    // create script tag
    const script = document.createElement("script");
    script.id = "defer_py";
    script.src = "https://cdn.jsdelivr.net/pyodide/latest/full/pyodide.js";
    document.head.appendChild(script);

    // wait for pyodide to load
    await new Promise((resolve) => {
        script.addEventListener("load", () => {
            script.classList.add("loaded");
            resolve(null);
        });
    });

    return (window as any).loadPyodide(options);
}
