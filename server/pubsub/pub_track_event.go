package pubsub

import (
	"github.com/GitMinIT/peera-callada/v4/server/transport"
)

type PubTrackEvent struct {
	PubTrack PubTrack                 `json:"pubTrack"`
	Type     transport.TrackEventType `json:"type"`
}
