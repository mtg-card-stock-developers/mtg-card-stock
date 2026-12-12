import { ValueObject } from "./ValueObject.js";

/** コマンド種別を表す値オブジェクト */
export class CommandType extends ValueObject<number> {
  static RoleCreate = new CommandType(1);
  static RoleDelete = new CommandType(2);
  static RolePerm = new CommandType(3);
  static RoleBind = new CommandType(4);
  static RoleSysbind = new CommandType(5);
  static Waiwai = new CommandType(6);
  static FeatureToggle = new CommandType(7);
}
