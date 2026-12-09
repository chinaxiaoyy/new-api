package system_setting

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestNormalizeServerAddressFallsBackForUnreachableAddresses(t *testing.T) {
	tests := []struct {
		name  string
		value string
		want  string
	}{
		{name: "empty falls back", value: "", want: DefaultServerAddress},
		{name: "whitespace falls back", value: "   ", want: DefaultServerAddress},
		{name: "localhost falls back", value: "http://localhost:3000", want: DefaultServerAddress},
		{name: "loopback IPv4 falls back", value: "http://127.0.0.1:3000", want: DefaultServerAddress},
		{name: "unspecified address falls back", value: "http://0.0.0.0:3000", want: DefaultServerAddress},
		{name: "loopback IPv6 falls back", value: "http://[::1]:3000", want: DefaultServerAddress},
		{name: "malformed address falls back", value: "localhost:3000", want: DefaultServerAddress},
		{name: "public address is preserved", value: "https://api.example.com", want: "https://api.example.com"},
		{name: "trailing slash is trimmed", value: "https://api.example.com/", want: "https://api.example.com"},
		{name: "public IPv4 is preserved", value: "http://101.126.85.46:3000", want: "http://101.126.85.46:3000"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			assert.Equal(t, tt.want, NormalizeServerAddress(tt.value))
		})
	}
}
