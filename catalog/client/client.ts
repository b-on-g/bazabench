namespace $ {

	export class $bog_bazabench_catalog_client extends $bog_bazabench_part {

		Shop( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_catalog_shop )
		}

		products( land: string ) {
			return this.Shop( land ).Products()?.remote_list() ?? []
		}

		lands( land: string ) {
			return [ ... new Set([ land, ... this.products( land ).map( product => product.land().link().str ) ]) ]
		}

		fill( items: number, layout: 'node' | 'area' ) {

			this.$.$giper_baza_auth.current().pass()
			const land = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]])
			const list = land.Data( $bog_bazabench_catalog_shop ).Products( null )!

			const products = Array.from( { length: items }, ( _, index )=> {
				const product = list.make( layout === 'area' ? land : null )
				product.Title( null )!.val( `Товар ${ index }` )
				product.Price( null )!.val( 100 + index )
				product.Description( null )!.val( `Описание товара ${ index } для замера каталога` )
				product.Image( null )!.val( `https://example.com/${ index }.jpg` )
				product.Stock( null )!.val( index % 50 )
				return product
			} )

			return [ ... new Set([ land, ... products.map( product => product.land() ) ]) ]
		}

		reprice( land: string, from: number, count: number, base: number ) {
			const products = this.products( land ).slice( from, from + count )
			for( const [ index, product ] of products.entries() ) product.Price( null )!.val( base + index )
			return [ ... new Set( products.map( product => product.land() ) ) ]
		}

		opened( land: string, items: number ) {
			const products = this.products( land )
			if( products.length < items ) return false
			return products.every( product => product.land().sync() && product.Price()?.val() !== undefined )
		}

		repriced( land: string, from: number, count: number, base: number ) {
			const products = this.products( land ).slice( from, from + count )
			if( products.length < count ) return false
			return products.every( ( product, index )=> product.land().sync() && product.Price()?.val() === base + index )
		}

		command( command: $bog_bazabench_command, started: number ) {
			const land = this.text( command, 'land' )
			switch( command.cmd ) {
				case 'catalog_fill': {
					const lands = this.fill( this.num( command, 'items' ), this.text( command, 'layout' ) as 'node' | 'area' )
					return { land: lands[ 0 ].link().str, ... this.base().save( lands ), started }
				}
				case 'catalog_reprice': return { ... this.base().save( this.reprice( land, this.num( command, 'from' ), this.num( command, 'count' ), this.num( command, 'base' ) ) ), started }
				case 'catalog_opened':
				case 'catalog_repriced': this.base().keep( this.lands( land ) ); return this.base().wait( command )
			}
			return super.command( command, started )
		}

		check( wait: $bog_bazabench_command ) {
			const land = this.text( wait, 'land' )
			switch( wait.cmd ) {
				case 'catalog_opened': return this.opened( land, this.num( wait, 'items' ) )
				case 'catalog_repriced': return this.repriced( land, this.num( wait, 'from' ), this.num( wait, 'count' ), this.num( wait, 'base' ) )
			}
			return super.check( wait )
		}

	}

}
