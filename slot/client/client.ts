namespace $ {

	export class $bog_bazabench_slot_client extends $mol_object2 {

		Dict( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $giper_baza_dict )
		}

		setup() {
			this.$.$giper_baza_auth.current().pass()
			const schedule = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_read ]])
			const requests = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]])
			return [ schedule, requests ]
		}

		request( requests: string, key: string, slot: number ) {
			this.Dict( requests ).dive( key, $giper_baza_atom_text, null )!.val( String( slot ) )
			return this.Dict( requests ).land()
		}

		arbitrate( requests: string, schedule: string ) {

			const dict = this.Dict( requests )
			const pending = dict.keys().map( key => {
				const atom = dict.dive( key, $giper_baza_atom_text )!
				return { key: String( key ), slot: atom.val(), time: atom.last_change()?.valueOf() ?? Infinity }
			} ).sort( ( a, b )=> a.time - b.time || a.key.localeCompare( b.key ) )

			const table = this.Dict( schedule )
			for( const { key, slot } of pending ) {
				if( !slot || table.dive( `slot${ slot }`, $giper_baza_atom_text )?.val() ) continue
				table.dive( `slot${ slot }`, $giper_baza_atom_text, null )!.val( key )
			}

			return table.land()
		}

		writable( requests: string ) {
			return this.Dict( requests ).can_change()
		}

		winner( schedule: string, slot: number ) {
			return this.Dict( schedule ).dive( `slot${ slot }`, $giper_baza_atom_text )?.val() ?? null
		}

		forge( schedule: string, slot: number, key: string ) {
			try {
				this.Dict( schedule ).dive( `slot${ slot }`, $giper_baza_atom_text, null )!.val( key )
				return 'accepted'
			} catch( error ) {
				if( $mol_promise_like( error ) ) $mol_fail_hidden( error )
				return 'rejected'
			}
		}

	}

}
