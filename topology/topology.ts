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

	export function $bog_bazabench_topology_arg( masters: readonly string[] ) {
		return 'giper_baza_yard_masters=' + masters.join( ',' )
	}

}
