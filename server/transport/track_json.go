package transport

import "github.com/GitMinIT/peera-callada/v4/server/identifiers"

type TrackJSON struct {
	TrackID identifiers.TrackID `json:"id"`
	PeerID  identifiers.PeerID  `json:"peerId"`
	Codec   Codec               `json:"codec"`
}
