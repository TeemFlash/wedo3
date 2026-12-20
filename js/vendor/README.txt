anthropic.mjs — официальный клиент Claude API для JavaScript (@anthropic-ai/sdk 1.23.0), собран в один файл esbuild.
Лицензия Apache-2.0 (LICENSE-anthropic-sdk.txt), часть кода под MIT (LICENSE-MIT-anthropic-sdk.txt).
Пересборка: npm i @anthropic-ai/sdk esbuild; echo "export { default } from '@anthropic-ai/sdk';" > entry.js; npx esbuild entry.js --bundle --format=esm --platform=browser --minify --outfile=anthropic.mjs
