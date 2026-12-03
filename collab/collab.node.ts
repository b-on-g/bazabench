namespace $ {

	export class $bog_bazabench_collab extends $mol_object {

		masters() {
			return [] as readonly string[]
		}

		members() {
			return 5
		}

		items() {
			return 50
		}

		rounds() {
			return 10
		}

		offline() {
			return 2
		}

		kind(): $bog_bazabench_client_kind {
			return 'node'
		}

		master_of( member: number ) {
			return this.masters()[ member % this.masters().length ]
		}

		@ $mol_mem_key
		Member( index: number ) {
			return $bog_bazabench_client_remote_make( this.kind(), this.master_of( index ), index )
		}

		member_list() {
			return Array.from( { length: this.members() }, ( _, index )=> this.Member( index ) )
		}

		report( phase: string, line: object ) {
			$bog_bazabench_report({ scenario: 'collab', client: this.kind(), phase, ... line })
		}

		@ $mol_action
		open() {

			const filled = this.Member( 0 ).call({ cmd: 'collab_fill', items: this.items() }) as $bog_bazabench_client_saved & { land: string }
			const opened = { cmd: 'collab_opened', land: filled.land, items: this.items() }
			const seen = $mol_wire_race( ... this.member_list().map( member => ()=> member.wait( opened, 60000, 50 ) ) )

			this.report( 'open', { items: this.items(), fill: filled.saved - filled.started, ... $bog_bazabench_stats( seen.map( stamp => stamp - filled.saved ) ) } )
			return filled.land
		}

		edits( round: number ) {
			return this.member_list().map( ( _, member ): $bog_bazabench_collab_edit => ({
				index: ( round * this.members() + member ) % this.items(),
				field: 'Note',
				value: `m${ member }r${ round }`,
			}) )
		}

		@ $mol_action
		round( land: string, round: number ) {

			const edits = this.edits( round )
			const has = { cmd: 'collab_has', land, edits: JSON.stringify( edits ) }
			$mol_wire_race( ... this.member_list().map( member => ()=> member.call( has ) ) )

			const started = $mol_wire_sync( Date ).now()
			const written = $mol_wire_race( ... this.member_list().map( ( member, index )=> ()=> member.call({
				cmd: 'collab_edit', land, edits: JSON.stringify([ edits[ index ] ]),
			}) as $bog_bazabench_client_saved ) )

			const seen = $mol_wire_race( ... this.member_list().map( member => ()=> member.wait( has, 30000, 50 ) ) )
			const times = seen.map( stamp => stamp - started )

			this.report( 'round', {
				round,
				write: $bog_bazabench_stats( written.map( saved => saved.saved - saved.started ) ),
				converge: $bog_bazabench_stats( times ),
			} )
			return times
		}

		@ $mol_action
		titles( land: string ) {
			for( let attempt = 0; attempt < 50; ++ attempt ) {
				const read = { cmd: 'collab_read', land, index: 0, field: 'Title' }
				const titles = $mol_wire_race( ... this.member_list().map( member => ()=> member.call( read ) as string ) )
				if( new Set( titles ).size === 1 ) return titles
				this.$.$mol_wait_timeout( 100 )
			}
			return $mol_wire_race( ... this.member_list().map( member => ()=> member.call({ cmd: 'collab_read', land, index: 0, field: 'Title' }) as string ) )
		}

		@ $mol_action
		away( land: string ) {

			const members = this.member_list()
			const away = Math.max( 1, Math.min( this.offline(), this.members() - 1 ) )
			const gone = members.slice( - away )
			$mol_wire_race( ... gone.map( member => ()=> member.reconnect( true ) ) )

			const edits = members.map( ( _, member ): $bog_bazabench_collab_edit => ({
				index: ( this.rounds() * this.members() + member ) % this.items(),
				field: 'Note',
				value: `away m${ member }`,
			}) )

			$mol_wire_race( ... members.map( ( member, index )=> ()=> member.call({
				cmd: 'collab_edit', land, edits: JSON.stringify([ edits[ index ], { index: 0, field: 'Title', value: `conflict m${ index }` } ]),
			}) ) )

			const has = { cmd: 'collab_has', land, edits: JSON.stringify( edits ) }
			$mol_wire_race( ... members.map( member => ()=> member.call( has ) ) )

			this.$.$mol_wait_timeout( 300 )
			const hidden = edits[ this.members() - 1 ]
			const leaked = $mol_wire_race( ... members.slice( 0, - away ).map( member => ()=> member.call({
				cmd: 'collab_read', land, index: hidden.index, field: hidden.field,
			}) === hidden.value ) ).filter( Boolean ).length

			const back = $mol_wire_race( ... gone.map( member => ()=> member.reconnect( false ) ) )
			const started = Math.max( ... back )
			$mol_wire_race( ... gone.map( member => ()=> member.call( has ) ) )

			const seen = $mol_wire_race( ... members.map( member => ()=> member.wait( has, 60000, 50 ) ) )
			const converge = seen.map( stamp => Math.max( 0, stamp - started ) )
			const titles = this.titles( land )

			this.report( 'offline', {
				away,
				converge: $bog_bazabench_stats( converge ),
				leaked,
				conflict: { consistent: new Set( titles ).size === 1, winner: titles[ 0 ] },
			} )
			return converge
		}

		@ $mol_action
		run() {

			$mol_wire_race( ... this.member_list().map( member => ()=> member.ready( 60000 ) ) )

			const land = this.open()
			const rounds = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) )
			const away = this.away( land )

			this.report( 'summary', {
				members: this.members(),
				masters: this.masters().length,
				items: this.items(),
				converge: $bog_bazabench_stats( rounds.flat() ),
				offline: $bog_bazabench_stats( away ),
			} )

		}

	}

}
