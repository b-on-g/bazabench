#!/bin/sh
cd /opt/bazabench && docker compose exec -T baza sh -c '
	cpu=$(awk "/^usage_usec/ { print \$2 }" /sys/fs/cgroup/cpu.stat)
	memory=$(cat /sys/fs/cgroup/memory.current)
	peak=$(cat /sys/fs/cgroup/memory.peak 2>/dev/null || echo null)
	disk=$(du -sk /giper/baza/.baza | cut -f1)
	echo "{\"cpu_usec\":$cpu,\"memory\":$memory,\"peak\":$peak,\"disk_kb\":$disk}"
'
