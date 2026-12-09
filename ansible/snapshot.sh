#!/bin/sh
if [ "$1" = loop ]; then
	while true; do sh "$0" >> "$2"; sleep 5; done
fi
[ -n "$1" ] && exec > "$1"
id=$(docker ps -q --no-trunc --filter label=com.docker.compose.project=bazabench --filter label=com.docker.compose.service=baza | head -1)
[ -z "$id" ] && exit 0
dir=$(find /sys/fs/cgroup -maxdepth 4 -type d -name "*$id*" 2>/dev/null | head -1)
[ -z "$dir" ] && exit 0
cpu=$(awk '/^usage_usec/ { print $2 }' "$dir/cpu.stat")
memory=$(cat "$dir/memory.current")
peak=$(cat "$dir/memory.peak" 2>/dev/null || echo null)
disk=$(du -sk $(docker inspect -f '{{range .Mounts}}{{.Source}} {{end}}' "$id") 2>/dev/null | awk '{ sum += $1 } END { print sum + 0 }')
at=$(date +%s%3N)
cores=$(nproc)
ram=$(awk '/^MemTotal/ { print $2 }' /proc/meminfo)
echo "{\"at\":$at,\"cores\":$cores,\"ram_kb\":$ram,\"cpu_usec\":${cpu:-0},\"memory\":${memory:-0},\"peak\":$peak,\"disk_kb\":$disk}"
