// Web stand-in for react-native-webview used ONLY by the screenshot script:
// an iframe exposing the injectJavaScript / onMessage surface LeafletMap uses.
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { View } from "react-native";

export const WebView = forwardRef<any, any>(function WebView({ source, style, onMessage }, ref) {
  const iframe = useRef<HTMLIFrameElement>(null);
  useImperativeHandle(ref, () => ({
    // Like a real WebView, a script error in the page never throws into React.
    injectJavaScript: (js: string) => {
      try {
        (iframe.current?.contentWindow as any)?.eval(js);
      } catch {}
    },
  }));
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.source === iframe.current?.contentWindow && typeof e.data === "string") {
        onMessage?.({ nativeEvent: { data: e.data } });
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onMessage]);
  const bridge =
    "<script>window.ReactNativeWebView={postMessage:function(m){parent.postMessage(m,'*')}}</script>";
  const html = String(source.html).replace("<head>", "<head>" + bridge);
  return (
    <View style={style}>
      <iframe ref={iframe} srcDoc={html} style={{ border: 0, width: "100%", height: "100%" }} title="map" />
    </View>
  );
});
export default WebView;
