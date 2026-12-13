#!/bin/bash
# Add Claude Code's public SSH key to root's authorized_keys. Run as root ON THE SERVER:
#   bash /srv/brentheltts/.claude/server/add-key.sh
# (Exists because the Hetzner web console mistypes shifted symbols like ~ & > _ .)
set -e
K=/srv/brentheltts/.claude/server/claude-code.pub
A=/root/.ssh/authorized_keys
mkdir -p /root/.ssh
chmod 700 /root/.ssh
touch "$A"
grep -qxF "$(cat "$K")" "$A" || cat "$K" >> "$A"
chmod 600 "$A"
tail -1 "$A"
echo "KEY OK"
