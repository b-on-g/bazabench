namespace $ {

	export type $bog_bazabench_collab_edit = { index: number, field: 'Title' | 'Status' | 'Note', value: string }

	export class $bog_bazabench_collab_client extends $bog_bazabench_part {

		tasks( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_collab_board ).Tasks()?.remote_list() ?? []
		}

		fill( items: number ) {

			this.$.$giper_baza_auth.current().pass()
			const land = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]])
			const list = land.Data( $bog_bazabench_collab_board ).Tasks( null )!

			for( let index = 0; index < items; ++ index ) {
				const task = list.make( null )
				task.Title( null )!.val( `Задача ${ index }` )
				task.Status( null )!.val( 'todo' )
				task.Note( null )!.val( '' )
			}

			return land
		}

		edit( land: string, edits: readonly $bog_bazabench_collab_edit[] ) {
			const tasks = this.tasks( land )
			for( const edit of edits ) tasks[ edit.index ][ edit.field ]( null )!.val( edit.value )
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) )
		}

		read( land: string, index: number, field: $bog_bazabench_collab_edit['field'] ) {
			return this.tasks( land )[ index ]?.[ field ]()?.val() ?? null
		}

		opened( land: string, items: number ) {
			const tasks = this.tasks( land )
			return tasks.length >= items && tasks.every( task => task.Title()?.val() !== undefined )
		}

		has( land: string, edits: readonly $bog_bazabench_collab_edit[] ) {
			const tasks = this.tasks( land )
			return edits.every( edit => tasks[ edit.index ]?.[ edit.field ]()?.val() === edit.value )
		}

		command( command: $bog_bazabench_command, started: number ) {
			const land = this.text( command, 'land' )
			switch( command.cmd ) {
				case 'collab_fill': {
					const made = this.fill( this.num( command, 'items' ) )
					return { land: made.link().str, ... this.base().save([ made ]), started }
				}
				case 'collab_edit': return { ... this.base().save([ this.edit( land, JSON.parse( this.text( command, 'edits' ) ) ) ]), started }
				case 'collab_read': return this.read( land, this.num( command, 'index' ), this.text( command, 'field' ) as $bog_bazabench_collab_edit[ 'field' ] )
				case 'collab_opened':
				case 'collab_has': this.base().keep([ land ]); return this.base().wait( command )
			}
			return super.command( command, started )
		}

		check( wait: $bog_bazabench_command ) {
			const land = this.text( wait, 'land' )
			switch( wait.cmd ) {
				case 'collab_opened': return this.opened( land, this.num( wait, 'items' ) )
				case 'collab_has': return this.has( land, JSON.parse( this.text( wait, 'edits' ) ) )
			}
			return super.check( wait )
		}

	}

}
