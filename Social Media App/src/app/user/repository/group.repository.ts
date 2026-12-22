import {AbstractRepository} from "../../../lib/db/abstract.repository";
import {IGroup} from "../interfaces/group.interface";
import {Group} from "../model/group.model";
import {injectable} from "tsyringe";

@injectable()
export class GroupRepository extends AbstractRepository<IGroup> {
  constructor() {
    super(Group);
  }
}