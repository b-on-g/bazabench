namespace $ {

	export type $bog_bazabench_host = {
		name: string
		url: string
		upstream?: readonly string[]
	}

	export function $bog_bazabench_topology( hosts: readonly $bog_bazabench_host[] ) {

		const urls = new Map( hosts.map( host => [ host.name, host.url ] ) )
		if( urls.size !== hosts.length ) $mol_fail( new Error( 'Имена серверов повторяются' ) )

		return new Map( hosts.map( ( host, index )=> {

			const names = host.upstream ?? ( index ? hosts.filter( other => other !== host ).map( other => other.name ) : [] )
			if( names.includes( host.name ) ) $mol_fail( new Error( `${ host.name } смотрит сам на себя` ) )

			const masters = names.map( name => urls.get( name ) ?? $mol_fail( new Error( `Нет сервера ${ name }` ) ) )
			return [ host.name, masters ]

		} ) )

	}

	export type $bog_bazabench_topology_kind = 'star' | 'tree'

	export function $bog_bazabench_topology_shape< Host extends { name: string, upstream?: readonly string[] } >( hosts: readonly Host[], kind: $bog_bazabench_topology_kind, branch = 2 ) {

		if( kind === 'star' ) return hosts.map( host => ({ ... host, upstream: undefined }) )
		if( kind !== 'tree' ) return $mol_fail( new Error( `Топология ${ kind }: нужна star или tree` ) )

		const above = ( index: number ): number[] => index ? [ Math.floor( ( index - 1 ) / branch ), ... above( Math.floor( ( index - 1 ) / branch ) ) ] : []
		return hosts.map( ( host, index )=> ({ ... host, upstream: above( index ).map( up => hosts[ up ].name ) }) )

	}

	export function $bog_bazabench_topology_hops( hosts: readonly $bog_bazabench_host[] ) {

		const index = new Map( hosts.map( ( host, at )=> [ host.name, at ] ) )
		const parent = hosts.map( ( host, at )=> {
			const up = host.upstream ? host.upstream[0] : at ? hosts[0].name : undefined
			return up === undefined ? -1 : index.get( up ) ?? -1
		} )

		const path = ( at: number ): number[] => at < 0 ? [] : [ at, ... path( parent[ at ] ) ]

		return ( from: number, to: number )=> {
			const one = path( from )
			const two = path( to )
			const common = one.find( at => two.includes( at ) )
			if( common === undefined ) return Infinity
			return one.indexOf( common ) + two.indexOf( common )
		}

	}

	export function $bog_bazabench_topology_arg( masters: readonly string[] ) {
		return 'giper_baza_yard_masters=' + masters.join( ',' )
	}

}
