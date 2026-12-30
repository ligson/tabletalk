// Windows shell for the offline Blood client.
package main

import (
	_ "embed"
	"net/url"
	"os"
	"path/filepath"
	"runtime"

	webview "github.com/jchv/go-webview2"
)

//go:embed index.html
var page []byte

func main() {
	runtime.LockOSThread()
	dir, err := os.MkdirTemp("", "tabletalk-")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(dir)
	path := filepath.Join(dir, "index.html")
	if err := os.WriteFile(path, page, 0600); err != nil {
		panic(err)
	}
	cache, err := os.UserCacheDir()
	if err != nil {
		panic(err)
	}
	w := webview.NewWithOptions(webview.WebViewOptions{DataPath: filepath.Join(cache, "tabletalk", "WebView2")})
	if w == nil {
		panic("Microsoft Edge WebView2 Runtime required")
	}
	defer w.Destroy()
	w.SetTitle("手谈 · tabletalk")
	w.SetSize(940, 800, webview.HintNone)
	local := url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(path)}
	w.Navigate(local.String())
	w.Run()
}
