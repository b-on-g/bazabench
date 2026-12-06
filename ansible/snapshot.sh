#!/bin/sh
if [ "$1" = loop ]; then
	while true; do sh "$0" >> "$2"; sleep 5; done
fi
[ -n "$1" ] && exec > "$1"
at=$(date +%s%3N)
cores=$(nproc)
ram=$(awk '/^MemTotal/ { print $2 }' /proc/meminfo)
inner=$(cd /opt/bazabench && docker compose exec -T baza sh -c '
	cpu=$(awk "/^usage_usec/ { print \$2 }" /sys/fs/cgroup/cpu.stat)
	memory=$(cat /sys/fs/cgroup/memory.current)
	peak=$(cat /sys/fs/cgroup/memory.peak 2>/dev/null || echo null)
	disk=$(du -sk /giper/baza/.baza | cut -f1)
	echo "{\"cpu_usec\":$cpu,\"memory\":$memory,\"peak\":$peak,\"disk_kb\":$disk}"
')
echo "{\"at\":$at,\"cores\":$cores,\"ram_kb\":$ram,${inner#\{}"
