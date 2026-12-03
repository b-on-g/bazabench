namespace $ {

	export type $bog_bazabench_cost_snapshot = {
		cpu_usec: number
		memory: number
		peak: number | null
		disk_kb: number
	}

	export function $bog_bazabench_cost(
		before: Record< string, $bog_bazabench_cost_snapshot >,
		after: Record< string, $bog_bazabench_cost_snapshot >,
	) {
		const mb = ( bytes: number )=> Math.round( bytes / 2 ** 20 )
		return Object.fromEntries( Object.entries( after ).map( ([ host, now ])=> {
			const was = before[ host ]
			return [ host, {
				cpu_s: was ? ( now.cpu_usec - was.cpu_usec ) / 1e6 : null,
				memory_mb: mb( now.memory ),
				peak_mb: now.peak === null ? null : mb( now.peak ),
				disk_kb: was ? now.disk_kb - was.disk_kb : null,
			} ]
		} ) )
	}

}
