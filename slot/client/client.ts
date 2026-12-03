namespace $ {

	export class $bog_bazabench_slot_client extends $bog_bazabench_part {

		@ $mol_mem
		arbiter( next = null as null | { requests: string, schedule: string } ) {
			return next
		}

		@ $mol_mem
		arbitration() {
			const arbiter = this.arbiter()
			return arbiter ? this.arbitrate( arbiter.requests, arbiter.schedule ) : null
		}

		auto() {
			this.arbitration()
		}

		Schedule( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_slot_schedule )
		}

		Queue( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_slot_queue )
		}

		places( schedule: string ) {
			return this.Schedule( schedule ).Places()?.remote_list() ?? []
		}

		setup( places: number ) {

			this.$.$giper_baza_auth.current().pass()
			const schedule = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_read ]])
			const requests = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]])

			const list = schedule.Data( $bog_bazabench_slot_schedule ).Places( null )!
			for( let index = 0; index < places; ++ index ) list.make( null ).Title( null )!.val( `Место ${ index }` )
			requests.Data( $bog_bazabench_slot_queue ).Requests( null )

			return [ schedule, requests ]
		}

		request( requests: string, key: string, place: number ) {
			const request = this.Queue( requests ).Requests( null )!.make( null )
			request.Place( null )!.val( place )
			request.Who( null )!.val( key )
			return request.land()
		}

		arbitrate( requests: string, schedule: string ) {

			const pending = ( this.Queue( requests ).Requests()?.remote_list() ?? [] ).map( request => ({
				key: request.Who()?.val() ?? '',
				place: request.Place()?.val() ?? -1,
				time: request.last_change()?.valueOf() ?? Infinity,
			}) ).sort( ( a, b )=> a.time - b.time || a.key.localeCompare( b.key ) )

			const places = this.places( schedule )
			for( const { key, place } of pending ) {
				if( !key || !places[ place ] || places[ place ].Owner()?.val() ) continue
				places[ place ].Owner( null )!.val( key )
			}

			return this.Schedule( schedule ).land()
		}

		writable( requests: string ) {
			return this.Queue( requests ).can_change()
		}

		winner( schedule: string, place: number ) {
			return this.places( schedule )[ place ]?.Owner()?.val() ?? null
		}

		forge( schedule: string, place: number, key: string ) {
			try {
				this.places( schedule )[ place ].Owner( null )!.val( key )
				return 'accepted'
			} catch( error ) {
				if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
				return 'rejected'
			}
		}

		command( command: $bog_bazabench_command, started: number ) {
			const schedule = this.text( command, 'schedule' )
			switch( command.cmd ) {
				case 'slot_setup': {
					const [ made, requests ] = this.setup( this.num( command, 'slots' ) )
					this.arbiter({ requests: requests.link().str, schedule: made.link().str })
					return { ... this.arbiter()!, ... this.base().save([ made, requests ]), started }
				}
				case 'slot_request': this.base().keep([ schedule ]); return { ... this.base().save([ this.request( this.text( command, 'requests' ), this.text( command, 'key' ), this.num( command, 'slot' ) ) ]), started }
				case 'slot_winner': return this.winner( schedule, this.num( command, 'slot' ) )
				case 'slot_forge': return this.forge( schedule, this.num( command, 'slot' ), this.text( command, 'key' ) )
				case 'slot_decided': this.base().keep([ schedule ]); return this.base().wait( command )
				case 'slot_ready': this.base().keep([ this.text( command, 'requests' ) ]); return this.base().wait( command )
			}
			return super.command( command, started )
		}

		check( wait: $bog_bazabench_command ) {
			switch( wait.cmd ) {
				case 'slot_decided': return this.winner( this.text( wait, 'schedule' ), this.num( wait, 'slot' ) ) !== null
				case 'slot_ready': return this.writable( this.text( wait, 'requests' ) )
			}
			return super.check( wait )
		}

	}

}
