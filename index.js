const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const uri = process.env.MONGODB_URI;
const port = 5000;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});
const run = async () => {

  try {

    await client.connect();


    // create folder in database 
    const db = client.db("hireloop_db");
    const jobCollection = db.collection("jobs");
    const companyCollection = db.collection("companies");
    const usersCollection = db.collection("user");
    const jobApplicationCollection = db.collection("applications");
    const planCollection = db.collection("plans");
    const subscriptionCollection = db.collection("subscriptions");

// Jobs related API

    // get for all jobs api

    app.get('/api/jobs', async(req, res) =>{
      const query = {};
      if(req.query.companyId){
        query.companyId = req.query.companyId;
      }
      if(req.query.status){
        query.status = req.query.status;
      }
      const cursor = jobCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    })

    // get job details by job id

    app.get('/api/jobs/:id', async (req, res) =>{
      const id = req.params.id;
      const query = {
        _id: new ObjectId(id)
      }
      const result = await jobCollection.findOne(query);
      res.send(result);
    })

    // post job by the recruiter
    app.post('/api/jobs', async (req, res) => {
        const job = req.body;
        const newJob = {
          ...job,
          createdAt: new Date()
        }
        const result = await jobCollection.insertOne(newJob);
        res.send(result);
    })

  // post job application by the job seeker

    app.post('/api/application', async (req, res) =>{
      const application = req.body;
      const newApplication = {
        ...application,
        createdAt: new Date()
      }
      const result = await jobApplicationCollection.insertOne(newApplication);
      res.send(result);
    })

    // GET job with login applicant and job id

    app.get('/api/my/application', async (req, res) =>{
      const query = {};
      if(req.query.applicantId){
        query.applicantId = req.query.applicantId;
      }

      if (req.query.jobId){
        query.jobId = req.query.jobId;
      }

      const cursor = jobApplicationCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    })
    

// Company related APIS

    // get for all companies data

    app.get('/api/companies', async(req, res) =>{

      const cursor = companyCollection.find();
      const result = await cursor.toArray();
      res.send(result);


    })


    // POST for company registration

    app.post('/api/companies', async(req, res) =>{
      const company = req.body;
      const newCompany = {
        ...company,
        createdAt: new Date()
      }
      const result = await companyCollection.insertOne(newCompany);
      res.send(result);
    })

    // get for specific company with id

    app.get('/api/my/companies', async(req, res) =>{
      const query = {};

      if(req.query.recruiterId){
        query.recruiterId = req.query.recruiterId;
      }

      const result = await companyCollection.findOne(query);
      res.send(result);
    })

    // Update company status by Admin 
    app.patch('/api/companies/:id', async(req, res) =>{
      const id = req.params.id;
      const updatedCompany = req.body;
      const filter = {_id: new ObjectId(id)};
      const updatedDoc = {
        $set: {
          status: updatedCompany.status
        }
      }
      const result = await companyCollection.updateOne(filter, updatedDoc);
      res.send(result);
    })

//Users related api

    app.get('/api/users', async(req, res) =>{

      const cursor = usersCollection.find();
      const result = await cursor.toArray();
      res.send(result);


    })


  // Plans related Api
    

    // GET plans api
    app.get('/api/plans', async(req,res) =>{
      const query = {}
       if(req.query.plan_id){
        query.plan_id = req.query.plan_id;
      }

      const plan = await planCollection.findOne(query);
      res.send(plan);

    })

    // Post Subscription api

   // Post Subscription api
  app.post('/api/subscriptions', async (req, res) => {
    const data = req.body;
    console.log("subscription data:", data);

    if (!data.email || !data.planId) {
      return res.status(400).send({ message: "email and planId are required" });
    }

    // already saved for this payment? then do nothing (insert er AGE check)
    const exists = await subscriptionCollection.findOne({ stripeSessionId: data.stripeSessionId });
    if (exists) return res.send({ alreadySaved: true });

    // the plan lasts 1 month from now
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);

    // save the subscription
    const subsInfo = {
      ...data,
      createdAt: new Date(),
      expiresAt,
    };


    await subscriptionCollection.insertOne(subsInfo);

    // update the user's plan
    const filter = { email: data.email.toLowerCase() };
    const updateDocument = {
      $set: { plan: data.planId },
    };

    const updateResult = await usersCollection.updateOne(filter, updateDocument);
    console.log("plan update:", updateResult);
    res.send(updateResult);
  });

  // the user's subscription that is not expired yet
  app.get('/api/subscriptions/active', async (req, res) => {
    const email = (req.query.email || "").toLowerCase();

    const subscription = await subscriptionCollection.findOne(
      { email, expiresAt: { $gt: new Date() } },
      { sort: { createdAt: -1 } }
    );

    res.json(subscription);
  });
    

   

   

    

    console.log(
      'Pinged your deployment. You successfully connected to MongoDB!'
    );
    // return result;
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}

run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('server is running')
})

app.listen(port, () => {
  console.log(`server is running on port ${port}`)
})