import { SettingsModel } from "../models/settings.model";

export class SettingsService {
  static async getSettings() {
    return SettingsModel.findOne();
  }

  static async updateSettings(body: any) {
    let settings = await SettingsModel.findOne();
    if (settings) {
      return SettingsModel.update(settings.id, body);
    } else {
      return SettingsModel.create({ ...body, id: "site-settings-singleton" });
    }
  }
}
export default SettingsService;
