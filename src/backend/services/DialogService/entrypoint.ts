	import { dialog } from 'electron';
	import fs from "node:fs/promises";
	export default {
		async selectBackupFile(): Promise<string | null> {
			const { canceled, filePaths } = await dialog.showOpenDialog({
				properties: ['openFile'],
				filters: [{ name: 'Database Backup', extensions: ['db', 'sqlite'] }]
			});
			return canceled ? null : filePaths[0];
		},

		async selectSavePath(
			defaultName = "repair_shop_backup.db"
		): Promise<string | null> {


			const {
				canceled,
				filePath
			} =
				await dialog.showSaveDialog({

					title:
						"Save File",

					defaultPath:
						defaultName,

				});


			return canceled
				? null
				: filePath || null;

		},
		async selectFile(): Promise<string | null> {

			const {
				canceled,
				filePaths
			} =
				await dialog.showOpenDialog({
					properties:[
						"openFile"
					]
				});


			return canceled
				? null
				: filePaths[0];

		},
		async readFile(
			filePath:string
		): Promise<ArrayBuffer> {

			const buffer =
				await fs.readFile(filePath);


			return buffer.buffer.slice(
				buffer.byteOffset,
				buffer.byteOffset + buffer.byteLength
			);

		}
	};