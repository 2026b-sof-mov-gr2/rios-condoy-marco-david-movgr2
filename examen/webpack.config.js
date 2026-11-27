const webpack = require("@nativescript/webpack");

module.exports = (env) => {
	webpack.init(env);

	// Excluir archivos de test de Node.js del build Android
	// (usan imports node:test, node:assert que no existen en NS)
	const originalResolveConfig = webpack.resolveConfig;
	webpack.resolveConfig = () => {
		const config = originalResolveConfig.call(webpack);
		
		// Ignorar archivos *.test.ts en el build
		config.module.rules.push({
			test: /\.test\.ts$/,
			use: 'null-loader',
		});

		return config;
	};

	return webpack.resolveConfig();
};