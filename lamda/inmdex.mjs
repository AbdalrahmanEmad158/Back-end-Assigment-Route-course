import {MongoClient, ObjectId} from "mongodb"
const client = new MongoClient("mongodb+srv://abdoemad1582004_db_user:6PDIGAXyDUJMVXhJ@cluster0.dfwecz3.mongodb.net")
const db = client.db("social-app-4")

const users = db.collection("users")

export const handler =async(event)=>
{
     const key = event.Records[0].s3.object.key;
     const userId = key.split("/")[1]
     users.updateOne({_id:new ObjectId(userId)},{$set:{profilePicPath:key}})
}