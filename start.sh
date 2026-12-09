#!/bin/sh
cd "$(dirname "$0")" || exit 1
case "$(uname -s)" in
  Darwin) NODE="./runtime/mac-x64/node" ;;
  Linux)  NODE="./runtime/linux-x64/node" ;;
  *)      NODE="" ;;
esac
if [ -n "$NODE" ] && [ -f "$NODE" ]; then
  chmod +x "$NODE" 2>/dev/null
  # macOS blocks files that came from a download; allow the bundled copy of Node
  [ "$(uname -s)" = "Darwin" ] && xattr -dr com.apple.quarantine runtime 2>/dev/null
else
  NODE="node"
fi
"$NODE" --disable-warning=ExperimentalWarning server.js
