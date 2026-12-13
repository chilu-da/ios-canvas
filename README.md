# iOS Canvas

画面を作って部品を配置し、リンクをつないで試せる iOS 風の UI エディタです。[GitHub Pages で開く](https://chilu-da.github.io/ios-canvas/)。

画面と部品の配色は iOS パレット（ライト・ダーク・コントラストを上げる）または任意の HEX 値で選べます。キャンバスは⌘／Ctrl＋ホイールで拡大縮小、スペース＋ドラッグまたは中ボタンドラッグで移動できます。右クリックまたは「⋯」で操作メニューを開きます。

プロジェクトはブラウザに保存されます。別のブラウザや前の試作から移す場合は、元の画面でJSONを書き出し、移行先で「JSONを開く」を選びます。

```sh
npm ci --ignore-scripts
npm run build:pages
npm test
```

UI には [Liquid Glass UI](https://liquidglass.onemorethink.dev/)（v3.4 beta）を使用しています。ライセンスは [THIRD_PARTY_NOTICES.txt](docs/THIRD_PARTY_NOTICES.txt) にまとめています。
