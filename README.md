# iOS Canvas

iOS 風の UI エディタです。
Link: https://chilu-da.github.io/ios-canvas/

画面と部品の配色は iOS パレット（ライト・ダーク・コントラストを上げる）または任意の HEX 値で選べます。キャンバスは⌘／Ctrl＋ホイールで拡大縮小、スペース＋ドラッグまたは中ボタンドラッグで移動できます。右クリックまたは「⋯」で操作メニューを開きます。

「プレビュー」で編集用のパネルを閉じた全画面に切り替わります。「編集に戻る」、Esc、またはブラウザの戻る操作で元のキャンバスに戻れます。プレビュー内の操作は編集データに保存されません。

初回は、写真とメニュー検索を備えた「北窓コーヒー」が開きます。既存のプロジェクトとサンプルは上書きしません。新しいサンプルは「編集」→プロジェクト名→「サンプルを追加」から別のプロジェクトとして試せます。

プロジェクトはブラウザに保存されます。別のブラウザや前の試作から移す場合は、元の画面でJSONを書き出し、移行先で「JSONを開く」を選びます。

```sh
npm ci --ignore-scripts
npm run build:pages
npm test
```

UI には [Liquid Glass UI](https://liquidglass.onemorethink.dev/)（v3.4 beta）を使用しています。ライセンスは [THIRD_PARTY_NOTICES.txt](docs/THIRD_PARTY_NOTICES.txt) にまとめています。
