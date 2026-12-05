namespace $ {

	export type $bog_bazabench_inventory_stand = {
		name: string
		tag?: string
		hosts: readonly {
			name: string
			ip: string
			user?: string
			upstream?: readonly string[]
			netem?: string
		}[]
	}

	export function $bog_bazabench_inventory( stand: $bog_bazabench_inventory_stand ) {

		for( const name of [ stand.name, ... stand.hosts.map( host => host.name ) ] ) {
			if( !/^[a-z0-9-]+$/.test( name ) ) $mol_fail( new Error( `Имя «${ name }» не годится для домена` ) )
		}

		const domain = ( host: $bog_bazabench_inventory_stand['hosts'][number] )=> `${ stand.name }-${ host.name }.${ host.ip }.ip.giper.dev`

		const masters = $bog_bazabench_topology( stand.hosts.map( host => ({
			name: host.name,
			url: `https://${ domain( host ) }/`,
			upstream: host.upstream,
		}) ) )

		const hosts = Object.fromEntries( stand.hosts.map( host => [ host.name, {
			ansible_host: host.ip,
			... host.user ? { ansible_user: host.user } : {},
			baza_domain: domain( host ),
			baza_masters: masters.get( host.name )!.join( ',' ),
			baza_tag: stand.tag ?? 'master',
			... host.netem ? { netem: host.netem } : {},
		} ] ) )

		return { all: { hosts } }
	}

}
