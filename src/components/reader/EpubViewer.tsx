import React, { useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, Platform } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import { ReaderSettings, Highlight } from '../../types';
import { TocItem } from '../../store/readerStore';

// Load the viewer HTML from local asset
const VIEWER_HTML = require('../../lib/epub/epubViewer.html');

export interface EpubViewerRef {
  navigateTo: (cfi: string) => void;
  navigateToHref: (href: string) => void;
  nextPage: () => void;
  prevPage: () => void;
  search: (query: string) => void;
  addHighlight: (cfi: string, color: string) => void;
  removeHighlight: (cfi: string) => void;
  loadHighlights: (highlights: Highlight[]) => void;
  getPosition: () => void;
}

interface EpubViewerProps {
  bookPath: string;
  startCfi?: string;
  settings: ReaderSettings;
  highlights: Highlight[];
  onPosition: (cfi: string, chapter: string, percentage: number) => void;
  onSelection: (cfi: string, text: string) => void;
  onToc: (toc: TocItem[]) => void;
  onReady?: () => void;
}

const EpubViewer = forwardRef<EpubViewerRef, EpubViewerProps>(
  ({ bookPath, startCfi, settings, highlights, onPosition, onSelection, onToc, onReady }, ref) => {
    const webviewRef = useRef<WebView>(null);
    const bookLoadedRef = useRef(false);

    const postMessage = useCallback((type: string, payload: Record<string, unknown> = {}) => {
      webviewRef.current?.postMessage(JSON.stringify({ type, payload }));
    }, []);

    useImperativeHandle(ref, () => ({
      navigateTo: (cfi) => postMessage('NAVIGATE', { cfi }),
      navigateToHref: (href) => postMessage('NAVIGATE', { href }),
      nextPage: () => postMessage('NAVIGATE', { delta: 1 }),
      prevPage: () => postMessage('NAVIGATE', { delta: -1 }),
      search: (query) => postMessage('SEARCH', { query }),
      addHighlight: (cfi, color) => postMessage('ADD_HIGHLIGHT', { cfi, color }),
      removeHighlight: (cfi) => postMessage('REMOVE_HIGHLIGHT', { cfi }),
      loadHighlights: (hl) => postMessage('LOAD_HIGHLIGHTS', { highlights: hl }),
      getPosition: () => postMessage('GET_POSITION'),
    }));

    const sendSettings = useCallback(() => {
      postMessage('UPDATE_SETTINGS', {
        bgColor: settings.backgroundColor,
        textColor: settings.textColor,
        fontSize: settings.fontSize,
        fontFamily: fontFamilyMap[settings.fontFamily] ?? settings.fontFamily,
        lineHeight: settings.lineHeight,
        margin: settings.marginHorizontal,
        scrollMode: settings.scrollMode,
      });
    }, [settings, postMessage]);

    const loadBook = useCallback(async () => {
      if (bookLoadedRef.current) return;
      try {
        const base64 = await FileSystem.readAsStringAsync(bookPath, {
          encoding: FileSystem.EncodingType.Base64,
        });
        postMessage('OPEN_BOOK', { base64, cfi: startCfi });
        postMessage('LOAD_HIGHLIGHTS', { highlights });
        bookLoadedRef.current = true;
      } catch (err) {
        console.error('Failed to load book:', err);
      }
    }, [bookPath, startCfi, highlights, postMessage]);

    useEffect(() => {
      sendSettings();
    }, [sendSettings]);

    const handleMessage = useCallback(
      (event: WebViewMessageEvent) => {
        try {
          const { type, payload } = JSON.parse(event.nativeEvent.data);
          switch (type) {
            case 'READY':
              sendSettings();
              loadBook();
              onReady?.();
              break;
            case 'POSITION':
              onPosition(payload.cfi, payload.chapter, payload.percentage);
              break;
            case 'SELECTION':
              onSelection(payload.cfi, payload.text);
              break;
            case 'TOC':
              onToc(payload.toc);
              break;
          }
        } catch {
          // ignore malformed messages
        }
      },
      [loadBook, sendSettings, onPosition, onSelection, onToc, onReady]
    );

    // Build HTML source - inject settings as CSS vars for fast initial render
    const htmlSource = Platform.OS === 'web'
      ? { uri: VIEWER_HTML }
      : { uri: `${FileSystem.bundleDirectory ?? ''}assets/epubViewer.html` };

    return (
      <WebView
        ref={webviewRef}
        source={VIEWER_HTML}
        style={[styles.webview, { backgroundColor: settings.backgroundColor }]}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        allowUniversalAccessFromFileURLs
        originWhitelist={['*']}
        mixedContentMode="always"
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
      />
    );
  }
);

EpubViewer.displayName = 'EpubViewer';
export { EpubViewer };

const fontFamilyMap: Record<string, string> = {
  serif: 'Georgia, "Times New Roman", serif',
  'sans-serif': 'Arial, Helvetica, sans-serif',
  monospace: '"Courier New", Courier, monospace',
};

const styles = StyleSheet.create({
  webview: {
    flex: 1,
  },
});
