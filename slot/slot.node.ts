namespace $ {

	export class $bog_bazabench_slot extends $mol_object {

		masters() {
			return [] as readonly string[]
		}

		clients() {
			return 20
		}

		slots() {
			return 5
		}

		kind(): $bog_bazabench_client_kind {
			return 'node'
		}

		@ $mol_mem
		Arbiter() {
			return $bog_bazabench_client_remote_make( 'node', this.masters()[ 0 ], 0 )
		}

		@ $mol_mem_key
		Client( index: number ) {
			return $bog_bazabench_client_remote_make( this.kind(), this.masters()[ index % this.masters().length ], index + 1 )
		}

		client_list() {
			return Array.from( { length: this.clients() }, ( _, index )=> this.Client( index ) )
		}

		slot_of( client: number ) {
			return client % this.slots()
		}

		key_of( client: number ) {
			return `c${ client }`
		}

		report( phase: string, line: object ) {
			$bog_bazabench_report({ scenario: 'slot', client: this.kind(), phase, ... line })
		}

		@ $mol_action
		view( index: number, schedule: string ) {
			const slots = Array.from( { length: this.slots() }, ( _, slot )=> this.Client( index ).call({ cmd: 'slot_winner', schedule, slot }) )
			return slots.join( ',' )
		}

		@ $mol_action
		views( schedule: string ) {
			return $mol_wire_race( ... this.client_list().map( ( _, index )=> ()=> this.view( index, schedule ) ) )
		}

		@ $mol_action
		forge( schedule: string, views: readonly string[] ) {

			const loser = this.client_list().findIndex( ( _, index )=> views[ 0 ].split( ',' )[ this.slot_of( index ) ] !== this.key_of( index ) )
			if( loser < 0 ) return { local: 'no loser', visible: 0 }

			const slot = this.slot_of( loser )
			const local = this.Client( loser ).call({ cmd: 'slot_forge', schedule, slot, key: this.key_of( loser ) }) as string
			this.$.$mol_wait_timeout( 500 )

			const seen = $mol_wire_race( ... this.client_list().map( ( client, index )=> ()=> index === loser ? null : client.call({ cmd: 'slot_winner', schedule, slot }) ) )
			return { local, visible: seen.filter( winner => winner === this.key_of( loser ) ).length }
		}

		@ $mol_action
		run() {

			this.Arbiter().ready()
			$mol_wire_race( ... this.client_list().map( client => ()=> client.ready( 60000 ) ) )

			const { requests, schedule } = this.Arbiter().call({ cmd: 'slot_setup', slots: this.slots() }) as { requests: string, schedule: string }

			const ready = { cmd: 'slot_ready', requests }
			$mol_wire_race( ... this.client_list().map( client => ()=> client.wait( ready, 30000, 20 ) ) )

			const decided = ( index: number )=> ({ cmd: 'slot_decided', schedule, slot: this.slot_of( index ) })
			$mol_wire_race( ... this.client_list().map( ( client, index )=> ()=> client.call( decided( index ) ) ) )

			const sent = $mol_wire_race( ... this.client_list().map( ( client, index )=> ()=> client.call({
				cmd: 'slot_request', requests, schedule, key: this.key_of( index ), slot: this.slot_of( index ),
			}) as $bog_bazabench_client_saved ) )

			const seen = $mol_wire_race( ... this.client_list().map( ( client, index )=> ()=> client.wait( decided( index ), 30000, 20 ) ) )
			const times = seen.map( ( stamp, index )=> stamp - sent[ index ].started )

			const views = this.views( schedule )
			const winners = views[ 0 ].split( ',' )
			const booked = this.client_list().filter( ( _, index )=> winners[ this.slot_of( index ) ] === this.key_of( index ) ).length

			this.report( 'summary', {
				clients: this.clients(),
				slots: this.slots(),
				masters: this.masters().length,
				decision: $bog_bazabench_stats( times ),
				booked,
				consistent: new Set( views ).size === 1,
				forge: this.forge( schedule, views ),
			} )

		}

	}

}
