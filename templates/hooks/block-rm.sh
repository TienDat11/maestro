#!/usr/bin/env sh
# block-rm.sh — PreToolUse sub-hook: reject rm -rf commands.
# Reads tool call JSON from stdin, exits non-zero if command is rm -rf.
# Protocol: exit 0 = allow, exit 1 = deny with reason on stderr.
# Windows-safe: strips \r from stdin to handle CRLF line endings.
set -u

INPUT=$(cat | tr -d '\r')
COMMAND=$(echo "$INPUT" | tr '{},' '\n\n\n' | grep -i '"command"' | sed 's/.*"command"[[:space:]]*:[[:space:]]*"//' | sed 's/".*//' 2>/dev/null || echo "")

# Unescape JSON escapes
COMMAND=$(printf "%b" "$COMMAND" 2>/dev/null || echo "$COMMAND")

if echo "$COMMAND" | grep -iqE '(^|[^a-zA-Z])rm[[:space:]]+(-rf|--recursive|-fr)' 2>/dev/null; then
  echo "BLOCKED: rm -rf is rejected by block-rm.sh" >&2
  exit 1
fi

exit 0
