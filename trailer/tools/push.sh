#!/bin/sh
# One-off push of the `trailer` branch to Chloe's repo with a device-code login kept in its own config dir; logs out afterwards.
GH=/Users/rentamac/.local/gh/bin/gh; LOG=/Users/rentamac/Documents/boxfive-trailer/out/push.log
export GH_CONFIG_DIR=$(mktemp -d /tmp/gh-chloe.XXXXXX); export GH_PROMPT_DISABLED=1 BROWSER=true GH_BROWSER=true
: > "$LOG"
printf '\n' | "$GH" auth login --hostname github.com --git-protocol https --web --skip-ssh-key >> "$LOG" 2>&1
who=$("$GH" api user -q .login 2>/dev/null)
echo "LOGIN=$who" >> "$LOG"
if [ "$who" = "cesiqoo814-png" ]; then
  cd /Users/rentamac/Documents/boxfive-trailer/.repo && git -c credential.helper= -c "credential.helper=!$GH auth git-credential" push -u origin trailer >> "$LOG" 2>&1; echo "PUSH_EXIT=$?" >> "$LOG"
else echo "PUSH_SKIPPED (not Chloe's account, or no authorisation)" >> "$LOG"; fi
[ -n "$who" ] && "$GH" auth logout --hostname github.com --user "$who" >> "$LOG" 2>&1
rm -rf "$GH_CONFIG_DIR"; echo "CLEANED" >> "$LOG"
