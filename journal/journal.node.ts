namespace $ {

	export class $bog_bazabench_journal extends $mol_object {

		dir() {
			return ''
		}

		meta() {
			return {} as Record< string, unknown >
		}

		@ $mol_mem
		file() {

			$mol_wire_solid()
			if( !this.dir() ) return null

			const stamp = new Date().toISOString()
			const given = this.meta()
			const baza = String( given.baza ?? 'unknown' )
			const meta = { stamp, version: `${ baza } ${ stamp.slice( 0, 10 ) }`, ... given }
			const name = `${ stamp.replace( /[:.]/g, '-' ) }-${ given.label ?? given.scenario ?? 'run' }-${ baza }.jsonl`
			const file = $node.path.join( this.dir(), name )

			$node.fs.mkdirSync( this.dir(), { recursive: true } )
			$node.fs.writeFileSync( file, JSON.stringify({ phase: 'meta', ... meta }) + '\n' )

			const index = $node.path.join( this.dir(), 'index.json' )
			const list = $node.fs.existsSync( index ) ? JSON.parse( $node.fs.readFileSync( index, 'utf8' ) ) as object[] : []
			$node.fs.writeFileSync( index, JSON.stringify( [ ... list, { file: name, ... meta } ], null, '\t' ) + '\n' )

			return file
		}

		write( line: object ) {
			const file = this.file()
			if( file ) $node.fs.appendFileSync( file, JSON.stringify( line ) + '\n' )
		}

	}

}
