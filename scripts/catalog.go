// Run from the pinned participant kit checkout. No changes to its catalog.
package main

import (
    "fmt"
    "os"

    "github.com/telegraphprotocol/telegraph-wasm-baseline/pkg/adapterbuild"
)

func main() {
    if len(os.Args) != 2 || (os.Args[1] != "inspect" && os.Args[1] != "require" && os.Args[1] != "quality") {
        fmt.Fprintln(os.Stderr, "expected inspect, require or quality")
        os.Exit(2)
    }
    blocked := false
    names := []string{"REGRESSION_VERIFY", "REGRESSION_VERIFY_GENERAL"}
    if os.Args[1] == "quality" {
        names = []string{"TASK_EXECUTION_QUALITY", "TASK_EXECUTION_QUALITY_GENERAL"}
    }
    for _, name := range names {
        class, err := adapterbuild.ResolveClass(name, "judgment")
        if err != nil || class != "judgment" {
            fmt.Printf("BLOCKED %s %v\n", name, err)
            blocked = true
        } else {
            fmt.Printf("SUPPORTED %s %s\n", name, class)
        }
    }
    if blocked && os.Args[1] != "inspect" {
        os.Exit(1)
    }
}
