package uuid

import (
	"github.com/google/uuid"
	"github.com/GitMinIT/peera-callada/v4/server/basen"
)

var defaultBaseNEncoder = basen.NewBaseNEncoder(basen.AlphabetBase62)

func New() string {
	value := uuid.New()

	return defaultBaseNEncoder.Encode(value[:])
}
