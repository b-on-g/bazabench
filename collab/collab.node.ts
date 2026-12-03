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
		run() {

			$mol_wire_race( ... this.member_list().map( member => ()=> member.ready( 60000 ) ) )

			const land = this.open()
			const rounds = Array.from( { length: this.rounds() }, ( _, round )=> this.round( land, round ) )

			this.report( 'summary', {
				members: this.members(),
				masters: this.masters().length,
				items: this.items(),
				converge: $bog_bazabench_stats( rounds.flat() ),
			} )

		}

	}

}
