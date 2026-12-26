// Copied into cmd/adapterbuild of the official kit before building it.
//
// The kit's compiled-in catalogue predates several live intents. This loads the scoring classes that
// Telegraph publishes in telegraph-bounties/catalog/intents.json through the kit's own UseClasses
// hook. Nothing else in the builder or the engine changes.
package main

import (
	"encoding/json"
	"os"

	"github.com/telegraphprotocol/telegraph-wasm-baseline/pkg/scoring/catalog"
)

type publishedIntent struct {
	Name    string            `json:"name"`
	Class   catalog.Class     `json:"class"`
	Intents []publishedIntent `json:"intents"`
}

func init() {
	path := os.Getenv("NETWORK_CATALOG")
	if path == "" {
		return
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		panic(err)
	}
	var families []publishedIntent
	if err := json.Unmarshal(raw, &families); err != nil {
		panic(err)
	}
	classes := map[string]catalog.Class{}
	for _, family := range families {
		if family.Class == "" {
			panic("empty class for family " + family.Name)
		}
		classes[family.Name] = family.Class
		for _, child := range family.Intents {
			if child.Class == "" {
				panic("empty class for intent " + child.Name)
			}
			classes[child.Name] = child.Class
		}
	}
	catalog.UseClasses(classes)
}
