package test

import (
	"github.com/GitMinIT/peera-callada/v4/server/logformatter"
	"github.com/GitMinIT/peera-callada/v4/server/logger"
)

func NewLogger() logger.Logger {
	return logger.NewFromEnv("PEERACALLADA_LOG").WithFormatter(logformatter.New())
}
