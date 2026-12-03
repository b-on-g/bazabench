namespace $ {

	export class $bog_bazabench_client extends $mol_rest_resource {

		@ $mol_mem
		lands( next = [] as readonly string[] ) {
			return next
		}

		@ $mol_mem
		waits( next = [] as readonly string[] ) {
			return next
		}

		Land( link: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( link ) )
		}

		_auto() {
			$mol_wire_watch()
			this.$.$giper_baza_glob.yard().sync()
			for( const link of this.lands() ) this.Land( link ).sync()
			for( const wait of this.waits() ) this.seen( wait )
		}

		@ $mol_mem_key
		seen( wait: string ) {
			const prev = $mol_wire_probe( ()=> this.seen( wait ) )
			if( prev ) return prev
			const { land, key, value } = JSON.parse( wait )
			const actual = this.Land( land ).Data( $giper_baza_dict ).dive( key, $giper_baza_atom_text )?.val()
			return actual === value ? Date.now() : null
		}

		keep( link: string ) {
			if( !this.lands().includes( link ) ) this.lands([ ... this.lands(), link ])
		}

		make() {
			this.$.$giper_baza_auth.current().pass()
			const link = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]]).link().str
			this.keep( link )
			return link
		}

		write( land: string, key: string, value: string ) {
			const started = $mol_wire_sync( Date ).now()
			this.keep( land )
			this.Land( land ).Data( $giper_baza_dict ).dive( key, $giper_baza_atom_text, null )!.val( value )
			this.Land( land ).units_saving()
			return { started, saved: Date.now() }
		}

		watch( land: string, key: string, value: string ) {
			this.keep( land )
			const wait = JSON.stringify({ land, key, value })
			if( !this.waits().includes( wait ) ) this.waits([ ... this.waits(), wait ])
			return this.seen( wait )
		}

		command( cmd: string, land: string, key: string, value: string ) {
			switch( cmd ) {
				case 'ping': return true
				case 'make': return this.make()
				case 'write': return this.write( land, key, value )
				case 'watch': return this.watch( land, key, value )
			}
			return $mol_fail( new Error( `Нет команды ${ cmd }` ) )
		}

		POST( msg: $mol_rest_message ) {
			const { cmd, land, key, value } = msg.data() as Record< string, string >
			msg.reply({ result: this.command( cmd, land, key, value ) })
		}

	}

}
