namespace $ {

	export type $bog_bazabench_stall_face = { master: string, port: string, land: string }

	export function $bog_bazabench_stall_faces( log: string ) {

		const events = [] as ( $bog_bazabench_stall_face & { message: string } )[]

		for( const line of log.split( '\n' ) ) {

			const head = /^(m\d+) (come|rise|done|warn)$/.exec( line )
			if( head ) {
				events.push({ master: head[ 1 ], message: '', port: '', land: '' })
				continue
			}

			const field = /^m\d+ \t(message|port|land) \\(.*)$/.exec( line )
			const event = events.at( -1 )
			if( !field || !event ) continue

			const [ , name, value ] = field
			if( name === 'message' ) event.message = value
			if( name === 'port' ) event.port = value
			if( name === 'land' ) event.land = /<(.*)>/.exec( value )?.[ 1 ] ?? value

		}

		const key = ( event: $bog_bazabench_stall_face )=> `${ event.master } ${ event.port } ${ event.land }`
		const answered = new Set( events.filter( event => event.message === 'Send Face' ).map( key ) )

		const unanswered = new Map< string, $bog_bazabench_stall_face >()
		for( const { master, port, land, message } of events ) {
			if( message !== 'Take Face' || answered.has( key({ master, port, land }) ) ) continue
			unanswered.set( key({ master, port, land }), { master, port, land } )
		}

		return [ ... unanswered.values() ]
	}

}
