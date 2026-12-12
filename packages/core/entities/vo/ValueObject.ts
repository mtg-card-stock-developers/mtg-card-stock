/** 単一の値をラップする不変の基底値オブジェクト */
export class ValueObject<T> {
  private readonly value: T;
  protected validator: (value: T) => boolean = (_t) => true;
  constructor(value: T) {
    this.value = value;
  }
  getValue(): T {
    return this.value;
  }

  isValid(): boolean {
    return this.validator(this.value);
  }
}

/** ValueObject<U> から内部プリミティブ型 U を取り出すユーティリティ型 */
export type Primitive<T> = T extends ValueObject<infer U> ? U : never;
