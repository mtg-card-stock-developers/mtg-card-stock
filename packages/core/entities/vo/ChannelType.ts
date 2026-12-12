import { ValueObject } from "./ValueObject.js";

/** チャンネルの種別（テキスト・ボイス等）を表す値オブジェクト */
export class ChannelType extends ValueObject<number> {
  static DiscordOther = new ChannelType(0);
  static DiscordDM = new ChannelType(1);
  static DiscordText = new ChannelType(2);
  static DiscordVoice = new ChannelType(3);
  static DiscordGroupDM = new ChannelType(4);
  static DiscordCategory = new ChannelType(5);
  static DiscordAnnouncement = new ChannelType(6);
  static DiscordAnnouncementThread = new ChannelType(7);
  static DiscordPublicThread = new ChannelType(8);
  static DiscordPrivateThread = new ChannelType(9);
  static DiscordStageVoice = new ChannelType(10);
  static DiscordForum = new ChannelType(11);
  static DiscordMedia = new ChannelType(12);

  /**
   * Discord の ChannelType(数値) を mtg-card-stock Core の ChannelType に変換します。
   */
  static fromDiscordChannelType(discordType: number): ChannelType {
    switch (discordType) {
      case 0: // GuildText
        return ChannelType.DiscordText;
      case 2: // GuildVoice
        return ChannelType.DiscordVoice;
      case 4: // GuildCategory
        return ChannelType.DiscordCategory;
      case 5: // GuildAnnouncement
        return ChannelType.DiscordAnnouncement;
      case 10: // AnnouncementThread
        return ChannelType.DiscordAnnouncementThread;
      case 11: // PublicThread
        return ChannelType.DiscordPublicThread;
      case 12: // PrivateThread
        return ChannelType.DiscordPrivateThread;
      case 13: // GuildStageVoice
        return ChannelType.DiscordStageVoice;
      case 15: // GuildForum
        return ChannelType.DiscordForum;
      case 16: // GuildMedia
        return ChannelType.DiscordMedia;
      default:
        return ChannelType.DiscordOther;
    }
  }
}
