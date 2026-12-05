namespace $ {

	export function $bog_bazabench_scenarios() {
		return {
			delivery: $bog_bazabench_delivery,
			catalog: $bog_bazabench_catalog,
			collab: $bog_bazabench_collab,
			slot: $bog_bazabench_slot,
			monitor: $bog_bazabench_monitor,
			stall: $bog_bazabench_stall,
			failover: $bog_bazabench_failover,
		} as Record< string, typeof $bog_bazabench_scenario >
	}

}
