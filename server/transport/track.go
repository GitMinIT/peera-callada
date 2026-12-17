package transport

import (
	"github.com/GitMinIT/peera-callada/v4/server/identifiers"
)

type Track interface {
	TrackID() identifiers.TrackID
	PeerID() identifiers.PeerID
	Codec() Codec
	SimpleTrack() SimpleTrack
}
