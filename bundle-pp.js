( function () {

	/**
 * Full-screen textured quad shader
 */

	const CopyShader = {
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'opacity': {
				value: 1.0
			}
		},
		vertexShader: /* glsl */`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader: /* glsl */`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );
			gl_FragColor.a *= opacity;


		}`
	};

	THREE.CopyShader = CopyShader;

} )();

;
( function () {

	/**
 * Luminosity
 * http://en.wikipedia.org/wiki/Luminosity
 */

	const LuminosityHighPassShader = {
		shaderID: 'luminosityHighPass',
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'luminosityThreshold': {
				value: 1.0
			},
			'smoothWidth': {
				value: 1.0
			},
			'defaultColor': {
				value: new THREE.Color( 0x000000 )
			},
			'defaultOpacity': {
				value: 0.0
			}
		},
		vertexShader: /* glsl */`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader: /* glsl */`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			vec3 luma = vec3( 0.299, 0.587, 0.114 );

			float v = dot( texel.xyz, luma );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`
	};

	THREE.LuminosityHighPassShader = LuminosityHighPassShader;

} )();

;
( function () {

	/**
 * Film grain & scanlines shader
 *
 * - ported from HLSL to WebGL / GLSL
 * https://web.archive.org/web/20210226214859/http://www.truevision3d.com/forums/showcase/staticnoise_colorblackwhite_scanline_shaders-t18698.0.html
 *
 * Screen Space Static Postprocessor
 *
 * Produces an analogue noise overlay similar to a film grain / TV static
 *
 * Original implementation and noise algorithm
 * Pat 'Hawthorne' Shearon
 *
 * Optimized scanlines + noise version with intensity scaling
 * Georg 'Leviathan' Steinrohder
 *
 * This version is provided under a Creative Commons Attribution 3.0 License
 * http://creativecommons.org/licenses/by/3.0/
 */

	const FilmShader = {
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'time': {
				value: 0.0
			},
			'nIntensity': {
				value: 0.5
			},
			'sIntensity': {
				value: 0.05
			},
			'sCount': {
				value: 4096
			},
			'grayscale': {
				value: 1
			}
		},
		vertexShader: /* glsl */`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader: /* glsl */`

		#include <common>

		// control parameter
		uniform float time;

		uniform bool grayscale;

		// noise effect intensity value (0 = no effect, 1 = full effect)
		uniform float nIntensity;

		// scanlines effect intensity value (0 = no effect, 1 = full effect)
		uniform float sIntensity;

		// scanlines effect count value (0 = no effect, 4096 = full effect)
		uniform float sCount;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

		// sample the source
			vec4 cTextureScreen = texture2D( tDiffuse, vUv );

		// make some noise
			float dx = rand( vUv + time );

		// add noise
			vec3 cResult = cTextureScreen.rgb + cTextureScreen.rgb * clamp( 0.1 + dx, 0.0, 1.0 );

		// get us a sine and cosine
			vec2 sc = vec2( sin( vUv.y * sCount ), cos( vUv.y * sCount ) );

		// add scanlines
			cResult += cTextureScreen.rgb * vec3( sc.x, sc.y, sc.x ) * sIntensity;

		// interpolate between source and result by intensity
			cResult = cTextureScreen.rgb + clamp( nIntensity, 0.0,1.0 ) * ( cResult - cTextureScreen.rgb );

		// convert to grayscale if desired
			if( grayscale ) {

				cResult = vec3( cResult.r * 0.3 + cResult.g * 0.59 + cResult.b * 0.11 );

			}

			gl_FragColor =  vec4( cResult, cTextureScreen.a );

		}`
	};

	THREE.FilmShader = FilmShader;

} )();

;
( function () {

	/**
 * Vignette shader
 * based on PaintEffect postprocess from ro.me
 * http://code.google.com/p/3-dreams-of-black/source/browse/deploy/js/effects/PaintEffect.js
 */

	const VignetteShader = {
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'offset': {
				value: 1.0
			},
			'darkness': {
				value: 1.0
			}
		},
		vertexShader: /* glsl */`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader: /* glsl */`

		uniform float offset;
		uniform float darkness;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			// Eskil's vignette

			vec4 texel = texture2D( tDiffuse, vUv );
			vec2 uv = ( vUv - vec2( 0.5 ) ) * vec2( offset );
			gl_FragColor = vec4( mix( texel.rgb, vec3( 1.0 - darkness ), dot( uv, uv ) ), texel.a );

		}`
	};

	THREE.VignetteShader = VignetteShader;

} )();

;
( function () {

	/**
 * Gamma Correction Shader
 * http://en.wikipedia.org/wiki/gamma_correction
 */

	const GammaCorrectionShader = {
		uniforms: {
			'tDiffuse': {
				value: null
			}
		},
		vertexShader: /* glsl */`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader: /* glsl */`

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 tex = texture2D( tDiffuse, vUv );

			gl_FragColor = LinearTosRGB( tex );

		}`
	};

	THREE.GammaCorrectionShader = GammaCorrectionShader;

} )();

;
( function () {

	class Pass {

		constructor() {

			// if set to true, the pass is processed by the composer
			this.enabled = true;

			// if set to true, the pass indicates to swap read and write buffer after rendering
			this.needsSwap = true;

			// if set to true, the pass clears its buffer before rendering
			this.clear = false;

			// if set to true, the result of the pass is rendered to screen. This is set automatically by EffectComposer.
			this.renderToScreen = false;

		}
		setSize() {}
		render() {

			console.error( 'THREE.Pass: .render() must be implemented in derived pass.' );

		}
		dispose() {}

	}

	// Helper for passes that need to fill the viewport with a single quad.

	const _camera = new THREE.OrthographicCamera( - 1, 1, 1, - 1, 0, 1 );

	// https://github.com/mrdoob/three.js/pull/21358

	const _geometry = new THREE.BufferGeometry();
	_geometry.setAttribute( 'position', new THREE.Float32BufferAttribute( [ - 1, 3, 0, - 1, - 1, 0, 3, - 1, 0 ], 3 ) );
	_geometry.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ 0, 2, 0, 0, 2, 0 ], 2 ) );
	class FullScreenQuad {

		constructor( material ) {

			this._mesh = new THREE.Mesh( _geometry, material );

		}
		dispose() {

			this._mesh.geometry.dispose();

		}
		render( renderer ) {

			renderer.render( this._mesh, _camera );

		}
		get material() {

			return this._mesh.material;

		}
		set material( value ) {

			this._mesh.material = value;

		}

	}

	THREE.FullScreenQuad = FullScreenQuad;
	THREE.Pass = Pass;

} )();

;
( function () {

	class ShaderPass extends THREE.Pass {

		constructor( shader, textureID ) {

			super();
			this.textureID = textureID !== undefined ? textureID : 'tDiffuse';
			if ( shader instanceof THREE.ShaderMaterial ) {

				this.uniforms = shader.uniforms;
				this.material = shader;

			} else if ( shader ) {

				this.uniforms = THREE.UniformsUtils.clone( shader.uniforms );
				this.material = new THREE.ShaderMaterial( {
					defines: Object.assign( {}, shader.defines ),
					uniforms: this.uniforms,
					vertexShader: shader.vertexShader,
					fragmentShader: shader.fragmentShader
				} );

			}

			this.fsQuad = new THREE.FullScreenQuad( this.material );

		}
		render( renderer, writeBuffer, readBuffer /*, deltaTime, maskActive */ ) {

			if ( this.uniforms[ this.textureID ] ) {

				this.uniforms[ this.textureID ].value = readBuffer.texture;

			}

			this.fsQuad.material = this.material;
			if ( this.renderToScreen ) {

				renderer.setRenderTarget( null );
				this.fsQuad.render( renderer );

			} else {

				renderer.setRenderTarget( writeBuffer );
				// TODO: Avoid using autoClear properties, see https://github.com/mrdoob/three.js/pull/15571#issuecomment-465669600
				if ( this.clear ) renderer.clear( renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil );
				this.fsQuad.render( renderer );

			}

		}
		dispose() {

			this.material.dispose();
			this.fsQuad.dispose();

		}

	}

	THREE.ShaderPass = ShaderPass;

} )();

;
( function () {

	class MaskPass extends THREE.Pass {

		constructor( scene, camera ) {

			super();
			this.scene = scene;
			this.camera = camera;
			this.clear = true;
			this.needsSwap = false;
			this.inverse = false;

		}
		render( renderer, writeBuffer, readBuffer /*, deltaTime, maskActive */ ) {

			const context = renderer.getContext();
			const state = renderer.state;

			// don't update color or depth

			state.buffers.color.setMask( false );
			state.buffers.depth.setMask( false );

			// lock buffers

			state.buffers.color.setLocked( true );
			state.buffers.depth.setLocked( true );

			// set up stencil

			let writeValue, clearValue;
			if ( this.inverse ) {

				writeValue = 0;
				clearValue = 1;

			} else {

				writeValue = 1;
				clearValue = 0;

			}

			state.buffers.stencil.setTest( true );
			state.buffers.stencil.setOp( context.REPLACE, context.REPLACE, context.REPLACE );
			state.buffers.stencil.setFunc( context.ALWAYS, writeValue, 0xffffffff );
			state.buffers.stencil.setClear( clearValue );
			state.buffers.stencil.setLocked( true );

			// draw into the stencil buffer

			renderer.setRenderTarget( readBuffer );
			if ( this.clear ) renderer.clear();
			renderer.render( this.scene, this.camera );
			renderer.setRenderTarget( writeBuffer );
			if ( this.clear ) renderer.clear();
			renderer.render( this.scene, this.camera );

			// unlock color and depth buffer for subsequent rendering

			state.buffers.color.setLocked( false );
			state.buffers.depth.setLocked( false );

			// only render where stencil is set to 1

			state.buffers.stencil.setLocked( false );
			state.buffers.stencil.setFunc( context.EQUAL, 1, 0xffffffff ); // draw if == 1
			state.buffers.stencil.setOp( context.KEEP, context.KEEP, context.KEEP );
			state.buffers.stencil.setLocked( true );

		}

	}
	class ClearMaskPass extends THREE.Pass {

		constructor() {

			super();
			this.needsSwap = false;

		}
		render( renderer /*, writeBuffer, readBuffer, deltaTime, maskActive */ ) {

			renderer.state.buffers.stencil.setLocked( false );
			renderer.state.buffers.stencil.setTest( false );

		}

	}

	THREE.ClearMaskPass = ClearMaskPass;
	THREE.MaskPass = MaskPass;

} )();

;
( function () {

	class RenderPass extends THREE.Pass {

		constructor( scene, camera, overrideMaterial, clearColor, clearAlpha ) {

			super();
			this.scene = scene;
			this.camera = camera;
			this.overrideMaterial = overrideMaterial;
			this.clearColor = clearColor;
			this.clearAlpha = clearAlpha !== undefined ? clearAlpha : 0;
			this.clear = true;
			this.clearDepth = false;
			this.needsSwap = false;
			this._oldClearColor = new THREE.Color();

		}
		render( renderer, writeBuffer, readBuffer /*, deltaTime, maskActive */ ) {

			const oldAutoClear = renderer.autoClear;
			renderer.autoClear = false;
			let oldClearAlpha, oldOverrideMaterial;
			if ( this.overrideMaterial !== undefined ) {

				oldOverrideMaterial = this.scene.overrideMaterial;
				this.scene.overrideMaterial = this.overrideMaterial;

			}

			if ( this.clearColor ) {

				renderer.getClearColor( this._oldClearColor );
				oldClearAlpha = renderer.getClearAlpha();
				renderer.setClearColor( this.clearColor, this.clearAlpha );

			}

			if ( this.clearDepth ) {

				renderer.clearDepth();

			}

			renderer.setRenderTarget( this.renderToScreen ? null : readBuffer );

			// TODO: Avoid using autoClear properties, see https://github.com/mrdoob/three.js/pull/15571#issuecomment-465669600
			if ( this.clear ) renderer.clear( renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil );
			renderer.render( this.scene, this.camera );
			if ( this.clearColor ) {

				renderer.setClearColor( this._oldClearColor, oldClearAlpha );

			}

			if ( this.overrideMaterial !== undefined ) {

				this.scene.overrideMaterial = oldOverrideMaterial;

			}

			renderer.autoClear = oldAutoClear;

		}

	}

	THREE.RenderPass = RenderPass;

} )();

;
( function () {

	class EffectComposer {

		constructor( renderer, renderTarget ) {

			this.renderer = renderer;
			if ( renderTarget === undefined ) {

				const size = renderer.getSize( new THREE.Vector2() );
				this._pixelRatio = renderer.getPixelRatio();
				this._width = size.width;
				this._height = size.height;
				renderTarget = new THREE.WebGLRenderTarget( this._width * this._pixelRatio, this._height * this._pixelRatio );
				renderTarget.texture.name = 'EffectComposer.rt1';

			} else {

				this._pixelRatio = 1;
				this._width = renderTarget.width;
				this._height = renderTarget.height;

			}

			this.renderTarget1 = renderTarget;
			this.renderTarget2 = renderTarget.clone();
			this.renderTarget2.texture.name = 'EffectComposer.rt2';
			this.writeBuffer = this.renderTarget1;
			this.readBuffer = this.renderTarget2;
			this.renderToScreen = true;
			this.passes = [];

			// dependencies

			if ( THREE.CopyShader === undefined ) {

				console.error( 'THREE.EffectComposer relies on THREE.CopyShader' );

			}

			if ( THREE.ShaderPass === undefined ) {

				console.error( 'THREE.EffectComposer relies on THREE.ShaderPass' );

			}

			this.copyPass = new THREE.ShaderPass( THREE.CopyShader );
			this.clock = new THREE.Clock();

		}
		swapBuffers() {

			const tmp = this.readBuffer;
			this.readBuffer = this.writeBuffer;
			this.writeBuffer = tmp;

		}
		addPass( pass ) {

			this.passes.push( pass );
			pass.setSize( this._width * this._pixelRatio, this._height * this._pixelRatio );

		}
		insertPass( pass, index ) {

			this.passes.splice( index, 0, pass );
			pass.setSize( this._width * this._pixelRatio, this._height * this._pixelRatio );

		}
		removePass( pass ) {

			const index = this.passes.indexOf( pass );
			if ( index !== - 1 ) {

				this.passes.splice( index, 1 );

			}

		}
		isLastEnabledPass( passIndex ) {

			for ( let i = passIndex + 1; i < this.passes.length; i ++ ) {

				if ( this.passes[ i ].enabled ) {

					return false;

				}

			}

			return true;

		}
		render( deltaTime ) {

			// deltaTime value is in seconds

			if ( deltaTime === undefined ) {

				deltaTime = this.clock.getDelta();

			}

			const currentRenderTarget = this.renderer.getRenderTarget();
			let maskActive = false;
			for ( let i = 0, il = this.passes.length; i < il; i ++ ) {

				const pass = this.passes[ i ];
				if ( pass.enabled === false ) continue;
				pass.renderToScreen = this.renderToScreen && this.isLastEnabledPass( i );
				pass.render( this.renderer, this.writeBuffer, this.readBuffer, deltaTime, maskActive );
				if ( pass.needsSwap ) {

					if ( maskActive ) {

						const context = this.renderer.getContext();
						const stencil = this.renderer.state.buffers.stencil;

						//context.stencilFunc( context.NOTEQUAL, 1, 0xffffffff );
						stencil.setFunc( context.NOTEQUAL, 1, 0xffffffff );
						this.copyPass.render( this.renderer, this.writeBuffer, this.readBuffer, deltaTime );

						//context.stencilFunc( context.EQUAL, 1, 0xffffffff );
						stencil.setFunc( context.EQUAL, 1, 0xffffffff );

					}

					this.swapBuffers();

				}

				if ( THREE.MaskPass !== undefined ) {

					if ( pass instanceof THREE.MaskPass ) {

						maskActive = true;

					} else if ( pass instanceof THREE.ClearMaskPass ) {

						maskActive = false;

					}

				}

			}

			this.renderer.setRenderTarget( currentRenderTarget );

		}
		reset( renderTarget ) {

			if ( renderTarget === undefined ) {

				const size = this.renderer.getSize( new THREE.Vector2() );
				this._pixelRatio = this.renderer.getPixelRatio();
				this._width = size.width;
				this._height = size.height;
				renderTarget = this.renderTarget1.clone();
				renderTarget.setSize( this._width * this._pixelRatio, this._height * this._pixelRatio );

			}

			this.renderTarget1.dispose();
			this.renderTarget2.dispose();
			this.renderTarget1 = renderTarget;
			this.renderTarget2 = renderTarget.clone();
			this.writeBuffer = this.renderTarget1;
			this.readBuffer = this.renderTarget2;

		}
		setSize( width, height ) {

			this._width = width;
			this._height = height;
			const effectiveWidth = this._width * this._pixelRatio;
			const effectiveHeight = this._height * this._pixelRatio;
			this.renderTarget1.setSize( effectiveWidth, effectiveHeight );
			this.renderTarget2.setSize( effectiveWidth, effectiveHeight );
			for ( let i = 0; i < this.passes.length; i ++ ) {

				this.passes[ i ].setSize( effectiveWidth, effectiveHeight );

			}

		}
		setPixelRatio( pixelRatio ) {

			this._pixelRatio = pixelRatio;
			this.setSize( this._width, this._height );

		}
		dispose() {

			this.renderTarget1.dispose();
			this.renderTarget2.dispose();
			this.copyPass.dispose();

		}

	}
	class Pass {

		constructor() {

			// if set to true, the pass is processed by the composer
			this.enabled = true;

			// if set to true, the pass indicates to swap read and write buffer after rendering
			this.needsSwap = true;

			// if set to true, the pass clears its buffer before rendering
			this.clear = false;

			// if set to true, the result of the pass is rendered to screen. This is set automatically by EffectComposer.
			this.renderToScreen = false;

		}
		setSize() {}
		render() {

			console.error( 'THREE.Pass: .render() must be implemented in derived pass.' );

		}

	}

	// Helper for passes that need to fill the viewport with a single quad.

	const _camera = new THREE.OrthographicCamera( - 1, 1, 1, - 1, 0, 1 );

	// https://github.com/mrdoob/three.js/pull/21358

	const _geometry = new THREE.BufferGeometry();
	_geometry.setAttribute( 'position', new THREE.Float32BufferAttribute( [ - 1, 3, 0, - 1, - 1, 0, 3, - 1, 0 ], 3 ) );
	_geometry.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ 0, 2, 0, 0, 2, 0 ], 2 ) );
	class FullScreenQuad {

		constructor( material ) {

			this._mesh = new THREE.Mesh( _geometry, material );

		}
		dispose() {

			this._mesh.geometry.dispose();

		}
		render( renderer ) {

			renderer.render( this._mesh, _camera );

		}
		get material() {

			return this._mesh.material;

		}
		set material( value ) {

			this._mesh.material = value;

		}

	}

	THREE.EffectComposer = EffectComposer;
	THREE.FullScreenQuad = FullScreenQuad;
	THREE.Pass = Pass;

} )();

;
( function () {

	/**
 * UnrealBloomPass is inspired by the bloom pass of Unreal Engine. It creates a
 * mip map chain of bloom textures and blurs them with different radii. Because
 * of the weighted combination of mips, and because larger blurs are done on
 * higher mips, this effect provides good quality and performance.
 *
 * Reference:
 * - https://docs.unrealengine.com/latest/INT/Engine/Rendering/PostProcessEffects/Bloom/
 */
	class UnrealBloomPass extends THREE.Pass {

		constructor( resolution, strength, radius, threshold ) {

			super();
			this.strength = strength !== undefined ? strength : 1;
			this.radius = radius;
			this.threshold = threshold;
			this.resolution = resolution !== undefined ? new THREE.Vector2( resolution.x, resolution.y ) : new THREE.Vector2( 256, 256 );

			// create color only once here, reuse it later inside the render function
			this.clearColor = new THREE.Color( 0, 0, 0 );

			// render targets
			this.renderTargetsHorizontal = [];
			this.renderTargetsVertical = [];
			this.nMips = 5;
			let resx = Math.round( this.resolution.x / 2 );
			let resy = Math.round( this.resolution.y / 2 );
			this.renderTargetBright = new THREE.WebGLRenderTarget( resx, resy );
			this.renderTargetBright.texture.name = 'UnrealBloomPass.bright';
			this.renderTargetBright.texture.generateMipmaps = false;
			for ( let i = 0; i < this.nMips; i ++ ) {

				const renderTargetHorizonal = new THREE.WebGLRenderTarget( resx, resy );
				renderTargetHorizonal.texture.name = 'UnrealBloomPass.h' + i;
				renderTargetHorizonal.texture.generateMipmaps = false;
				this.renderTargetsHorizontal.push( renderTargetHorizonal );
				const renderTargetVertical = new THREE.WebGLRenderTarget( resx, resy );
				renderTargetVertical.texture.name = 'UnrealBloomPass.v' + i;
				renderTargetVertical.texture.generateMipmaps = false;
				this.renderTargetsVertical.push( renderTargetVertical );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			}

			// luminosity high pass material

			if ( THREE.LuminosityHighPassShader === undefined ) console.error( 'THREE.UnrealBloomPass relies on THREE.LuminosityHighPassShader' );
			const highPassShader = THREE.LuminosityHighPassShader;
			this.highPassUniforms = THREE.UniformsUtils.clone( highPassShader.uniforms );
			this.highPassUniforms[ 'luminosityThreshold' ].value = threshold;
			this.highPassUniforms[ 'smoothWidth' ].value = 0.01;
			this.materialHighPassFilter = new THREE.ShaderMaterial( {
				uniforms: this.highPassUniforms,
				vertexShader: highPassShader.vertexShader,
				fragmentShader: highPassShader.fragmentShader,
				defines: {}
			} );

			// Gaussian Blur Materials
			this.separableBlurMaterials = [];
			const kernelSizeArray = [ 3, 5, 7, 9, 11 ];
			resx = Math.round( this.resolution.x / 2 );
			resy = Math.round( this.resolution.y / 2 );
			for ( let i = 0; i < this.nMips; i ++ ) {

				this.separableBlurMaterials.push( this.getSeperableBlurMaterial( kernelSizeArray[ i ] ) );
				this.separableBlurMaterials[ i ].uniforms[ 'texSize' ].value = new THREE.Vector2( resx, resy );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			}

			// Composite material
			this.compositeMaterial = this.getCompositeMaterial( this.nMips );
			this.compositeMaterial.uniforms[ 'blurTexture1' ].value = this.renderTargetsVertical[ 0 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture2' ].value = this.renderTargetsVertical[ 1 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture3' ].value = this.renderTargetsVertical[ 2 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture4' ].value = this.renderTargetsVertical[ 3 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture5' ].value = this.renderTargetsVertical[ 4 ].texture;
			this.compositeMaterial.uniforms[ 'bloomStrength' ].value = strength;
			this.compositeMaterial.uniforms[ 'bloomRadius' ].value = 0.1;
			this.compositeMaterial.needsUpdate = true;
			const bloomFactors = [ 1.0, 0.8, 0.6, 0.4, 0.2 ];
			this.compositeMaterial.uniforms[ 'bloomFactors' ].value = bloomFactors;
			this.bloomTintColors = [ new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ) ];
			this.compositeMaterial.uniforms[ 'bloomTintColors' ].value = this.bloomTintColors;

			// copy material
			if ( THREE.CopyShader === undefined ) {

				console.error( 'THREE.UnrealBloomPass relies on THREE.CopyShader' );

			}

			const copyShader = THREE.CopyShader;
			this.copyUniforms = THREE.UniformsUtils.clone( copyShader.uniforms );
			this.copyUniforms[ 'opacity' ].value = 1.0;
			this.materialCopy = new THREE.ShaderMaterial( {
				uniforms: this.copyUniforms,
				vertexShader: copyShader.vertexShader,
				fragmentShader: copyShader.fragmentShader,
				blending: THREE.AdditiveBlending,
				depthTest: false,
				depthWrite: false,
				transparent: true
			} );
			this.enabled = true;
			this.needsSwap = false;
			this._oldClearColor = new THREE.Color();
			this.oldClearAlpha = 1;
			this.basic = new THREE.MeshBasicMaterial();
			this.fsQuad = new THREE.FullScreenQuad( null );

		}
		dispose() {

			for ( let i = 0; i < this.renderTargetsHorizontal.length; i ++ ) {

				this.renderTargetsHorizontal[ i ].dispose();

			}

			for ( let i = 0; i < this.renderTargetsVertical.length; i ++ ) {

				this.renderTargetsVertical[ i ].dispose();

			}

			this.renderTargetBright.dispose();

			//

			for ( let i = 0; i < this.separableBlurMaterials.length; i ++ ) {

				this.separableBlurMaterials[ i ].dispose();

			}

			this.compositeMaterial.dispose();
			this.materialCopy.dispose();
			this.basic.dispose();

			//

			this.fsQuad.dispose();

		}
		setSize( width, height ) {

			let resx = Math.round( width / 2 );
			let resy = Math.round( height / 2 );
			this.renderTargetBright.setSize( resx, resy );
			for ( let i = 0; i < this.nMips; i ++ ) {

				this.renderTargetsHorizontal[ i ].setSize( resx, resy );
				this.renderTargetsVertical[ i ].setSize( resx, resy );
				this.separableBlurMaterials[ i ].uniforms[ 'texSize' ].value = new THREE.Vector2( resx, resy );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			}

		}
		render( renderer, writeBuffer, readBuffer, deltaTime, maskActive ) {

			renderer.getClearColor( this._oldClearColor );
			this.oldClearAlpha = renderer.getClearAlpha();
			const oldAutoClear = renderer.autoClear;
			renderer.autoClear = false;
			renderer.setClearColor( this.clearColor, 0 );
			if ( maskActive ) renderer.state.buffers.stencil.setTest( false );

			// Render input to screen

			if ( this.renderToScreen ) {

				this.fsQuad.material = this.basic;
				this.basic.map = readBuffer.texture;
				renderer.setRenderTarget( null );
				renderer.clear();
				this.fsQuad.render( renderer );

			}

			// 1. Extract Bright Areas

			this.highPassUniforms[ 'tDiffuse' ].value = readBuffer.texture;
			this.highPassUniforms[ 'luminosityThreshold' ].value = this.threshold;
			this.fsQuad.material = this.materialHighPassFilter;
			renderer.setRenderTarget( this.renderTargetBright );
			renderer.clear();
			this.fsQuad.render( renderer );

			// 2. Blur All the mips progressively

			let inputRenderTarget = this.renderTargetBright;
			for ( let i = 0; i < this.nMips; i ++ ) {

				this.fsQuad.material = this.separableBlurMaterials[ i ];
				this.separableBlurMaterials[ i ].uniforms[ 'colorTexture' ].value = inputRenderTarget.texture;
				this.separableBlurMaterials[ i ].uniforms[ 'direction' ].value = UnrealBloomPass.BlurDirectionX;
				renderer.setRenderTarget( this.renderTargetsHorizontal[ i ] );
				renderer.clear();
				this.fsQuad.render( renderer );
				this.separableBlurMaterials[ i ].uniforms[ 'colorTexture' ].value = this.renderTargetsHorizontal[ i ].texture;
				this.separableBlurMaterials[ i ].uniforms[ 'direction' ].value = UnrealBloomPass.BlurDirectionY;
				renderer.setRenderTarget( this.renderTargetsVertical[ i ] );
				renderer.clear();
				this.fsQuad.render( renderer );
				inputRenderTarget = this.renderTargetsVertical[ i ];

			}

			// Composite All the mips

			this.fsQuad.material = this.compositeMaterial;
			this.compositeMaterial.uniforms[ 'bloomStrength' ].value = this.strength;
			this.compositeMaterial.uniforms[ 'bloomRadius' ].value = this.radius;
			this.compositeMaterial.uniforms[ 'bloomTintColors' ].value = this.bloomTintColors;
			renderer.setRenderTarget( this.renderTargetsHorizontal[ 0 ] );
			renderer.clear();
			this.fsQuad.render( renderer );

			// Blend it additively over the input texture

			this.fsQuad.material = this.materialCopy;
			this.copyUniforms[ 'tDiffuse' ].value = this.renderTargetsHorizontal[ 0 ].texture;
			if ( maskActive ) renderer.state.buffers.stencil.setTest( true );
			if ( this.renderToScreen ) {

				renderer.setRenderTarget( null );
				this.fsQuad.render( renderer );

			} else {

				renderer.setRenderTarget( readBuffer );
				this.fsQuad.render( renderer );

			}

			// Restore renderer settings

			renderer.setClearColor( this._oldClearColor, this.oldClearAlpha );
			renderer.autoClear = oldAutoClear;

		}
		getSeperableBlurMaterial( kernelRadius ) {

			return new THREE.ShaderMaterial( {
				defines: {
					'KERNEL_RADIUS': kernelRadius,
					'SIGMA': kernelRadius
				},
				uniforms: {
					'colorTexture': {
						value: null
					},
					'texSize': {
						value: new THREE.Vector2( 0.5, 0.5 )
					},
					'direction': {
						value: new THREE.Vector2( 0.5, 0.5 )
					}
				},
				vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
				fragmentShader: `#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 texSize;
				uniform vec2 direction;

				float gaussianPdf(in float x, in float sigma) {
					return 0.39894 * exp( -0.5 * x * x/( sigma * sigma))/sigma;
				}
				void main() {
					vec2 invSize = 1.0 / texSize;
					float fSigma = float(SIGMA);
					float weightSum = gaussianPdf(0.0, fSigma);
					vec3 diffuseSum = texture2D( colorTexture, vUv).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianPdf(x, fSigma);
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`
			} );

		}
		getCompositeMaterial( nMips ) {

			return new THREE.ShaderMaterial( {
				defines: {
					'NUM_MIPS': nMips
				},
				uniforms: {
					'blurTexture1': {
						value: null
					},
					'blurTexture2': {
						value: null
					},
					'blurTexture3': {
						value: null
					},
					'blurTexture4': {
						value: null
					},
					'blurTexture5': {
						value: null
					},
					'bloomStrength': {
						value: 1.0
					},
					'bloomFactors': {
						value: null
					},
					'bloomTintColors': {
						value: null
					},
					'bloomRadius': {
						value: 0.0
					}
				},
				vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
				fragmentShader: `varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`
			} );

		}

	}
	UnrealBloomPass.BlurDirectionX = new THREE.Vector2( 1.0, 0.0 );
	UnrealBloomPass.BlurDirectionY = new THREE.Vector2( 0.0, 1.0 );

	THREE.UnrealBloomPass = UnrealBloomPass;

} )();

;
// Procedural audio (no sample files). Same synth code runs live (WebAudio) and offline (for preview video audio).
var Audio_=(function(){
  var ctx=null,master=null,verb=null,noiseBuf=null,live=false,log=[];
  function mkNoise(c,secs){var b=c.createBuffer(1,Math.floor(c.sampleRate*secs),c.sampleRate),d=b.getChannelData(0);var s=12345;for(var i=0;i<d.length;i++){s=(s*1103515245+12345)&0x7fffffff;d[i]=(s/0x3fffffff)-1}return b}
  function mkVerb(c){var len=Math.floor(c.sampleRate*1.4),b=c.createBuffer(2,len,c.sampleRate);for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch),s=777+ch*31;for(var i=0;i<len;i++){s=(s*1103515245+12345)&0x7fffffff;d[i]=((s/0x3fffffff)-1)*Math.pow(1-i/len,3.2)}}var cv=c.createConvolver();cv.buffer=b;return cv}
  function setup(c){var m=c.createGain();m.gain.value=.9;var comp=c.createDynamicsCompressor();m.connect(comp);comp.connect(c.destination);var v=mkVerb(c);var vg=c.createGain();vg.gain.value=.35;v.connect(vg);vg.connect(m);return {c:c,master:m,verb:v,noise:mkNoise(c,2)}}
  function env(g,t,a,d,peak){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
  function noiseSrc(E,t,dur,off){var s=E.c.createBufferSource();s.buffer=E.noise;s.loop=true;s.start(t,off||0);s.stop(t+dur);return s}
  function route(E,node,pan,wet){var out=node;if(E.c.createStereoPanner){var p=E.c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan||0));node.connect(p);out=p}out.connect(E.master);if(wet){var w=E.c.createGain();w.gain.value=wet;out.connect(w);w.connect(E.verb)}}
  var synth={
    buy:function(E,t,p){var c=E.c;[0,.07].forEach(function(d,i){var o=c.createOscillator();o.type='triangle';o.frequency.value=i?1568:1175;var g=c.createGain();env(g,t+d,.004,.18,.35);o.connect(g);route(E,g,0,.2);o.start(t+d);o.stop(t+d+.25)})},
    heal:function(E,t,p){var c=E.c;[0,.12,.24].forEach(function(d,i){var o=c.createOscillator();o.type='sine';o.frequency.value=[523,659,784][i];var g=c.createGain();env(g,t+d,.01,.35,.3);o.connect(g);route(E,g,0,.4);o.start(t+d);o.stop(t+d+.45)})},
    pin:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.12,Math.random()),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=3000;var g=c.createGain();env(g,t,.001,.07,.5);n.connect(hp);hp.connect(g);route(E,g,.2,.2);var o=c.createOscillator();o.type='square';o.frequency.setValueAtTime(900,t+.05);o.frequency.exponentialRampToValueAtTime(400,t+.1);var g2=c.createGain();env(g2,t+.05,.002,.06,.15);o.connect(g2);route(E,g2,.2,0);o.start(t+.05);o.stop(t+.14)},
    boom:function(E,t,p){var c=E.c,v=p.vol||1;
      var n=noiseSrc(E,t,1.6,Math.random()*1.2),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(2400,t);lp.frequency.exponentialRampToValueAtTime(110,t+1.3);var g=c.createGain();env(g,t,.004,1.3,1.5*v);n.connect(lp);lp.connect(g);route(E,g,p.pan||0,1.1);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(96,t);o.frequency.exponentialRampToValueAtTime(22,t+.9);var g2=c.createGain();env(g2,t,.006,1.0,1.6*v);o.connect(g2);route(E,g2,0,.4);o.start(t);o.stop(t+1.1);
      var n2=noiseSrc(E,t,.25,Math.random()),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=1800;var g3=c.createGain();env(g3,t,.001,.12,.9*v);n2.connect(hp);hp.connect(g3);route(E,g3,p.pan||0,.3)},
    shot:function(E,t,p){var c=E.c;
      var n=noiseSrc(E,t,.5,Math.random()*1.5),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(2600,t);bp.frequency.exponentialRampToValueAtTime(500,t+.25);bp.Q.value=.7;var g=c.createGain();env(g,t,.002,.28,1.1);n.connect(bp);bp.connect(g);route(E,g,0,.9);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(38,t+.22);var g2=c.createGain();env(g2,t,.002,.3,1.0);o.connect(g2);route(E,g2,0,.2);o.start(t);o.stop(t+.4);
      var n2=noiseSrc(E,t,.12,.3),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=3500;var g3=c.createGain();env(g3,t,.001,.06,.5);n2.connect(hp);hp.connect(g3);route(E,g3,0,.5);
      var tc=t+.3,nc=noiseSrc(E,tc,.05,Math.random()*2),cb=c.createBiquadFilter();cb.type='bandpass';cb.frequency.value=5200;cb.Q.value=9;var cg=c.createGain();env(cg,tc,.001,.05,.2);nc.connect(cb);cb.connect(cg);route(E,cg,.25,.4)},
    reload:function(E,t,p){var c=E.c;[0.25,0.75,1.45,1.85].forEach(function(dt,i){var n=noiseSrc(E,t+dt,.12,i*.3),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=i%2?2400:1500;bp.Q.value=6;var g=c.createGain();env(g,t+dt,.002,.07,.6);n.connect(bp);bp.connect(g);route(E,g,0.1,.15);
      var o=c.createOscillator();o.type='square';o.frequency.value=i%2?820:520;var g2=c.createGain();env(g2,t+dt,.001,.03,.12);o.connect(g2);route(E,g2,.1,.1);o.start(t+dt);o.stop(t+dt+.06)})},
    hit:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.25,Math.random()),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=p.head?1800:700;var g=c.createGain();env(g,t,.002,.14,p.head?.9:.7);n.connect(lp);lp.connect(g);route(E,g,p.pan||0,.3);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(p.head?220:110,t);o.frequency.exponentialRampToValueAtTime(50,t+.12);var g2=c.createGain();env(g2,t,.002,.15,.6);o.connect(g2);route(E,g2,p.pan||0,.1);o.start(t);o.stop(t+.25);
      if(p.head){var n3=noiseSrc(E,t,.09,Math.random()*2),hp2=c.createBiquadFilter();hp2.type='highpass';hp2.frequency.value=2200;var g4=c.createGain();env(g4,t,.001,.05,.85);n3.connect(hp2);hp2.connect(g4);route(E,g4,p.pan||0,.15)}},
    groan:function(E,t,p){var c=E.c,dur=p.dead?1.4:.9,f0=(p.f||85);var o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0*1.25,t);o.frequency.linearRampToValueAtTime(f0*(p.dead?.6:.85),t+dur);
      var lfo=c.createOscillator();lfo.frequency.value=6;var lg=c.createGain();lg.gain.value=f0*.05;lfo.connect(lg);lg.connect(o.frequency);lfo.start(t);lfo.stop(t+dur);
      var f1=c.createBiquadFilter();f1.type='bandpass';f1.frequency.setValueAtTime(450,t);f1.frequency.linearRampToValueAtTime(700,t+dur*.5);f1.Q.value=4;
      var f2=c.createBiquadFilter();f2.type='bandpass';f2.frequency.value=1100;f2.Q.value=5;
      var g=c.createGain();var vol=(p.vol||.5);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+dur*.25);g.gain.linearRampToValueAtTime(vol*.6,t+dur*.7);g.gain.linearRampToValueAtTime(0,t+dur);
      var n=noiseSrc(E,t,dur,Math.random()),ng=c.createGain();ng.gain.value=.5;n.connect(ng);ng.connect(f1);o.connect(f1);o.connect(f2);f1.connect(g);var f2g=c.createGain();f2g.gain.value=.4;f2.connect(f2g);f2g.connect(g);route(E,g,p.pan||0,.35);o.start(t);o.stop(t+dur)},
    imp:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.1,Math.random()),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(1900,t);bp.frequency.exponentialRampToValueAtTime(700,t+.09);bp.Q.value=1.6;var g=c.createGain();env(g,t,.001,.08,(p.vol||.5)*.8);n.connect(bp);bp.connect(g);route(E,g,p.pan||0,.25);var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(60,t+.1);var g2=c.createGain();env(g2,t,.002,.1,(p.vol||.5)*.5);o.connect(g2);route(E,g2,p.pan||0,.1);o.start(t);o.stop(t+.2)},
    snarl:function(E,t,p){var c=E.c,f0=p.big?70:120,dur=p.big?.3:.18;var o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0*1.35,t);o.frequency.exponentialRampToValueAtTime(f0*.8,t+dur);var bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=p.big?420:820;bp.Q.value=3;var g=c.createGain();env(g,t,.012,dur,(p.big?.75:.5)*(p.vol||.6));o.connect(bp);bp.connect(g);route(E,g,p.pan||0,.18);o.start(t);o.stop(t+dur+.06);var n=noiseSrc(E,t,dur,Math.random()),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=1400;var g2=c.createGain();env(g2,t,.008,dur*.7,.18);n.connect(hp);hp.connect(g2);route(E,g2,p.pan||0,.1)},
    pulse:function(E,t,p){var c=E.c,v=(p.vol||.5);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(760,t+.44);var g=c.createGain();env(g,t,.04,.5,v*.5);o.connect(g);route(E,g,p.pan||0,.55);o.start(t);o.stop(t+.62);
      var n=noiseSrc(E,t,.5,Math.random()),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(850,t);bp.frequency.exponentialRampToValueAtTime(2700,t+.42);bp.Q.value=2.2;var g2=c.createGain();env(g2,t,.02,.45,v*.26);n.connect(bp);bp.connect(g2);route(E,g2,p.pan||0,.65)},
    hb:function(E,t,p){var c=E.c;[0,.19].forEach(function(d,i){var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(i?44:52,t+d);o.frequency.exponentialRampToValueAtTime(i?30:34,t+d+.17);var g=c.createGain();env(g,t+d,.008,.17,i?.55:.85);o.connect(g);route(E,g,0,.08);o.start(t+d);o.stop(t+d+.3)})},
    whiff:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.3,Math.random()),bp=c.createBiquadFilter();bp.type='bandpass';bp.Q.value=2.2;bp.frequency.setValueAtTime(1500,t);bp.frequency.exponentialRampToValueAtTime(300,t+.27);var g=c.createGain();env(g,t,.02,.22,(p.vol||.4)*.8);n.connect(bp);bp.connect(g);route(E,g,p.pan||0,.2)},
    sting:function(E,t,p){var c=E.c;[0,.055].forEach(function(d,i){var o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(i?84:56,t+d);o.frequency.exponentialRampToValueAtTime(i?60:40,t+d+.85);var g=c.createGain();env(g,t+d,.05,1.4,.2);var lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=560;o.connect(lp);lp.connect(g);route(E,g,0,.55);o.start(t+d);o.stop(t+d+1.7)})},
    hurt:function(E,t,p){var c=E.c;var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(40,t+.3);var g=c.createGain();env(g,t,.005,.35,.9);o.connect(g);route(E,g,0,.1);o.start(t);o.stop(t+.5);
      var n=noiseSrc(E,t,.2,1),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;var g2=c.createGain();env(g2,t,.002,.15,.6);n.connect(lp);lp.connect(g2);route(E,g2,0,.1)},
    ambience:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,p.dur,0.5),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;var g=c.createGain();g.gain.value=.12;n.connect(lp);lp.connect(g);
      var lfo=c.createOscillator();lfo.frequency.value=.13;var lg=c.createGain();lg.gain.value=.07;lfo.connect(lg);lg.connect(g.gain);lfo.start(t);lfo.stop(t+p.dur);g.connect(E.master);
      var n2=noiseSrc(E,t,p.dur,1.1),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800;bp.Q.value=.5;var g2=c.createGain();g2.gain.value=.012;n2.connect(bp);bp.connect(g2);g2.connect(E.master);
      var fl=c.createOscillator();fl.type='sawtooth';fl.frequency.value=50;var fg=c.createGain();fg.gain.value=.012;fl.connect(fg);fg.connect(E.master);fl.start(t);fl.stop(t+p.dur);
      var rn3=noiseSrc(E,t,p.dur,0.2),hp3=c.createBiquadFilter();hp3.type='bandpass';hp3.frequency.value=4200;hp3.Q.value=.35;var rg3=c.createGain();rg3.gain.value=.02;rn3.connect(hp3);hp3.connect(rg3);rg3.connect(E.master);
      var rlfo=c.createOscillator();rlfo.frequency.value=.21;var rlg=c.createGain();rlg.gain.value=.008;rlfo.connect(rlg);rlg.connect(rg3.gain);rlfo.start(t);rlfo.stop(t+p.dur);
      for(var mt=t+4+Math.random()*3;mt<t+p.dur;mt+=7+Math.random()*6){try{synth.groan(E,mt,{pan:Math.random()*1.6-.8,vol:.1+Math.random()*.12,f:55+Math.random()*45})}catch(e){}}}
  };
  var E=null;
  function now(){return (typeof T!=='undefined')?T:0}
  function panOf(pos){return pos?Math.max(-1,Math.min(1,pos.x/8)):0}
  function volOf(pos){if(!pos)return .5;var d=Math.hypot(pos.x,pos.z);return Math.max(.08,Math.min(.9,1.8/(1+d*.35)))}
  function emit(type,p){
    if(typeof CAP!=='undefined'&&CAP){log.push({t:now(),type:type,p:p||{}});return}
    if(!E)return;try{if(!sample(type,p||{}))synth[type](E,E.c.currentTime+.005,p||{})}catch(e){}}
  var SB={},SN={shot:['shot_sks'],shotsg:['shot_sg'],reload:['reload1'],reload2:['reload2'],step:[1,2,3,4,5,6].map(function(i){return 'step'+i}),breath:['breath'],hit:[1,2,3,4,5,6].map(function(i){return 'hit'+i}),street:['street'],hurt:['hurt1','hurt2','hurt3','hurt4'],groan:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].map(function(i){return 'growl'+i})};
  function sload(){if(!E||sload.d)return;sload.d=1;[].concat(SN.shot,SN.shotsg,SN.groan,SN.reload,SN.reload2,SN.hurt,SN.step,SN.breath,SN.hit,SN.street).forEach(function(n){fetch('snd/'+n+'.ogg').then(function(r){return r.arrayBuffer()}).then(function(b){return E.c.decodeAudioData(b)}).then(function(d){SB[n]=d;if(n=='street')startStreet()}).catch(function(){})});setTimeout(function(){if(!SB.street)synth.ambience(E,E.c.currentTime,{dur:3600})},8000)}
  function startStreet(){var s=E.c.createBufferSource();s.buffer=SB.street;s.loop=true;var g=E.c.createGain();g.gain.value=.4;s.connect(g);g.connect(E.master||E.c.destination);s.start()}
  function breathe(){}
  function sample(type,p){var key=type=='shot'&&p.sg?'shotsg':type;if(type=='reload'&&SB.reload1&&SB.reload2){setTimeout(function(){sample('reload2x',{})},1300)}if(type=='reload2x')key='reload2';var L=SN[key];if(!L)return false;var n=L[Math.floor(Math.random()*L.length)],buf=SB[n];if(!buf)return false;
    var c=E.c,src=c.createBufferSource();src.buffer=buf;src.playbackRate.value=key=='step'?.85+Math.random()*.3:key=='hit'?(p.head?.8:1)*(.92+Math.random()*.16):key=='hurt'?.95+Math.random()*.1:key=='groan'?(p.dead?.85:.9+Math.random()*.25):(p.k=='smg'?1.28:p.k=='awp'?.68:.97)+Math.random()*.06;
    var g=c.createGain();g.gain.value=key=='groan'?Math.min(1,(p.vol||.5)*1.6):key=='step'?(p.vol||.3):key=='hit'?(p.head?.95:.7):.9;var out=g;if(c.createStereoPanner){var pn=c.createStereoPanner();pn.pan.value=p.pan||0;g.connect(pn);out=pn}
    src.connect(g);out.connect(E.master||c.destination);src.start(c.currentTime+.003);return true}
  return {
    unlock:function(){if(typeof CAP!=='undefined'&&CAP)return;if(E){if(E.c.state=='suspended')E.c.resume();return}
      try{var AC=window.AudioContext||window.webkitAudioContext;var c=new AC();E=setup(c);if(c.state=='suspended')c.resume();sload()}catch(e){}},
    shot:function(sg,k){emit('shot',{sg:sg,k:k});if(k=='awp')emit('boom',{pan:0,vol:.3})},buy:function(){emit('buy')},heal:function(){emit('heal')},pin:function(){emit('pin')},reload:function(){emit('reload')},
    hit:function(head){emit('hit',{head:head})},
    boom:function(pos,v){emit('boom',{pan:panOf(pos),vol:v||Math.max(.55,Math.min(1,volOf(pos)*2))})},
    groan:function(pos,dead){emit('groan',{pan:panOf(pos),vol:volOf(pos),dead:dead,f:70+Math.random()*40})},
    hurt:function(){emit('hurt')},whiff:function(pos){emit('whiff',{pan:panOf(pos),vol:volOf(pos)})},hb:function(){emit('hb')},pulse:function(pos){emit('pulse',{pan:panOf(pos),vol:volOf(pos)})},snarl:function(pos,big){emit('snarl',{pan:panOf(pos),vol:volOf(pos),big:!!big})},imp:function(pos){emit('imp',{pan:panOf(pos),vol:volOf(pos)*.7})},sting:function(){emit('sting')},
    step:function(pos,run){if(typeof CAP!=='undefined'&&CAP){log.push({t:now(),type:'step',p:{pan:panOf(pos),vol:Math.min(.5,volOf(pos)*(run?.55:.4))}});return}if(!E)return;emit('step',{pan:panOf(pos),vol:Math.min(.5,volOf(pos)*(run?.55:.4))})},
    breathe:function(on){if(!E||!SB.breath)return;if(on&&!breathe.s){var s=E.c.createBufferSource();s.buffer=SB.breath;s.loop=true;var g=E.c.createGain();g.gain.value=.0;g.gain.linearRampToValueAtTime(.8,E.c.currentTime+1);s.connect(g);g.connect(E.master||E.c.destination);s.start();breathe.s=s;breathe.g=g}else if(!on&&breathe.s){var s2=breathe.s;breathe.g.gain.linearRampToValueAtTime(0,E.c.currentTime+.8);setTimeout(function(){try{s2.stop()}catch(e){}},900);breathe.s=null}},
    log:log,synth:synth,setup:setup,bufs:SB
  };
})();
