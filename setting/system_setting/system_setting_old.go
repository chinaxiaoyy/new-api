package system_setting

import (
	"net"
	"net/url"
	"strings"
)

// DefaultServerAddress is the public base URL copied into client examples.
// Replace it here when the production HTTPS domain is ready.
const DefaultServerAddress = "http://101.126.85.46:3000"

var ServerAddress = DefaultServerAddress
var TaskPublicAddress = ""
var WorkerUrl = ""
var WorkerValidKey = ""
var WorkerAllowHttpImageRequestEnabled = false

// NormalizeServerAddress replaces an empty or unreachable local address with
// the configured public default so copied client examples never point at the
// customer's own machine.
func NormalizeServerAddress(value string) string {
	trimmed := strings.TrimRight(strings.TrimSpace(value), "/")
	if trimmed == "" {
		return DefaultServerAddress
	}
	parsed, err := url.Parse(trimmed)
	if err != nil || parsed.Hostname() == "" {
		return DefaultServerAddress
	}
	host := strings.ToLower(parsed.Hostname())
	if host == "localhost" {
		return DefaultServerAddress
	}
	if ip := net.ParseIP(host); ip != nil && (ip.IsLoopback() || ip.IsUnspecified()) {
		return DefaultServerAddress
	}
	return trimmed
}

func EnableWorker() bool {
	return WorkerUrl != ""
}
